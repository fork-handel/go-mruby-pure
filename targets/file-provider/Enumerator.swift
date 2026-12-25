import FileProvider
import Foundation
import OSLog

/// Enumeration, in both forms the system asks for:
///
/// - `enumerateItems`: one container at a time (the provider root lists
///   drives, every other container is a PROPFIND with Depth 1).
/// - `enumerateChanges`: the diff since the last sync anchor. There is no
///   server change feed wired up (the app signals us on domain changes), so
///   this computes the diff against a snapshot of the whole tree taken at
///   the previous call: a full walk, compared identifier by identifier.
///   Correct at any scale this app serves today; replace the walk with the
///   sync API if it ever gets slow.
final class Enumerator: NSObject, NSFileProviderEnumerator {
    private let container: NSFileProviderItemIdentifier
    private let api: API

    init(container: NSFileProviderItemIdentifier, api: API) {
        self.container = container
        self.api = api
    }

    func invalidate() {}

    func enumerateItems(for observer: NSFileProviderEnumerationObserver, startingAt page: NSFileProviderPage) {
        Task {
            do {
                let items = try await children(of: container)
                log.debug("plaat-fp enumerated \(items.count, privacy: .public) in \(self.container.rawValue, privacy: .public)")
                observer.didEnumerate(items)
                observer.finishEnumerating(upTo: nil)
            } catch {
                log.error("plaat-fp enumerate \(self.container.rawValue, privacy: .public) failed: \(String(describing: error), privacy: .public)")
                observer.finishEnumeratingWithError(Errors.map(error))
            }
        }
    }

    func enumerateChanges(for observer: NSFileProviderChangeObserver, startingAt page: NSFileProviderPage) {
        Task {
            do {
                let items = try await allItems()
                let snapshot = Snapshot.load(account: api.account)
                var changed: [Item] = []
                var current: [String: String] = [:]
                for item in items {
                    let key = item.itemIdentifier.rawValue
                    let version = "\(item.version)|\(item.size)"
                    current[key] = version
                    if snapshot[key] != version {
                        changed.append(item)
                    }
                }
                let deleted = snapshot.keys
                    .filter { current[$0] == nil }
                    .map { NSFileProviderItemIdentifier(rawValue: $0) }
                let anchor = Snapshot.save(account: api.account, snapshot: current)
                log.debug("plaat-fp changes: \(changed.count, privacy: .public) changed, \(deleted.count, privacy: .public) deleted")
                if !changed.isEmpty {
                    observer.didUpdate(changed)
                }
                if !deleted.isEmpty {
                    observer.didDeleteItems(withIdentifiers: deleted)
                }
                observer.finishEnumeratingChanges(upTo: anchor, moreComing: false)
            } catch {
                log.error("plaat-fp enumerateChanges failed: \(String(describing: error), privacy: .public)")
                observer.finishEnumeratingWithError(Errors.map(error))
            }
        }
    }

    func currentSyncAnchor(completionHandler: @escaping (NSFileProviderSyncAnchor?) -> Void) {
        completionHandler(Snapshot.anchor(account: api.account))
    }

    // MARK: - Listing

    func children(of container: NSFileProviderItemIdentifier) async throws -> [Item] {
        // The working set is what stays available offline; nothing is pinned.
        if container == .workingSet { return [] }

        if container == .rootContainer {
            return try await driveItems()
        }

        guard let id = ItemID(container) else { throw NSFileProviderError(.noSuchItem) }
        return try await listFolder(id)
    }

    private func driveItems() async throws -> [Item] {
        try await api.drives().map { drive in
            var entry = API.Entry()
            entry.isFolder = true
            return Item(id: ItemID(drive: drive.id, path: "/"), entry: entry, displayName: drive.name)
        }
    }

    private func listFolder(_ id: ItemID) async throws -> [Item] {
        // The first PROPFIND response is the container itself.
        let entries = try await api.propfind(drive: id.drive, path: id.path, depth: 1).dropFirst()
        return entries.compactMap { entry in
            guard let name = Enumerator.name(of: entry) else { return nil }
            return Item(id: id.child(name), entry: entry)
        }
    }

    /// Every item in every drive, breadth-first. Only used to diff against
    /// the previous snapshot for `enumerateChanges`.
    private func allItems() async throws -> [Item] {
        var result = try await driveItems()
        var queue = result.compactMap { ItemID($0.itemIdentifier) }
        var index = 0
        while index < queue.count {
            let folder = queue[index]
            index += 1
            for item in try await listFolder(folder) {
                result.append(item)
                if item.isFolder, let child = ItemID(item.itemIdentifier) {
                    queue.append(child)
                }
            }
        }
        return result
    }

    /// Last path segment of the (percent-encoded) href.
    private static func name(of entry: API.Entry) -> String? {
        let href = entry.href.removingPercentEncoding ?? entry.href
        let name = href.split(separator: "/").last.map(String.init)
        return (name?.isEmpty == false) ? name : nil
    }
}

/// The last full-tree snapshot, persisted in the App Group so it survives
/// this process being relaunched between change enumerations. The anchor is
/// a counter bumped on every save -- opaque to the system, it only has to
/// differ when the snapshot does.
enum Snapshot {
    private static var defaults: UserDefaults? { UserDefaults(suiteName: appGroup) }

    static func load(account: String) -> [String: String] {
        defaults?.dictionary(forKey: "fpSnapshot.\(account)") as? [String: String] ?? [:]
    }

    static func anchor(account: String) -> NSFileProviderSyncAnchor? {
        let counter = defaults?.integer(forKey: "fpAnchor.\(account)") ?? 0
        guard counter > 0 else { return nil }
        return NSFileProviderSyncAnchor(Data(String(counter).utf8))
    }

    /// Persists the snapshot and returns the new anchor.
    static func save(account: String, snapshot: [String: String]) -> NSFileProviderSyncAnchor {
        let d = defaults
        d?.set(snapshot, forKey: "fpSnapshot.\(account)")
        let counter = (d?.integer(forKey: "fpAnchor.\(account)") ?? 0) + 1
        d?.set(counter, forKey: "fpAnchor.\(account)")
        return NSFileProviderSyncAnchor(Data(String(counter).utf8))
    }
}

/// An HTTP status the server answered with, kept so the caller can tell the
/// cases apart before they are flattened into an NSFileProviderError.
struct ServerError: Error {
    let status: Int
}

enum Errors {
    /// Transient failures must NOT come back as `NSFileProviderError`. Its
    /// catch-all, `.cannotSynchronize`, is documented as permanent -- "the
    /// system will not retry syncing those items, until either: The operating
    /// system has been updated. The FileProvider extension has been updated.
    /// The item is modified on disk." (NSFileProviderError.h). An ordinary
    /// Cocoa error is retried instead.
    private static func transient(_ status: Int) -> Error {
        NSError(
            domain: NSCocoaErrorDomain, code: NSFileWriteUnknownError,
            userInfo: [NSLocalizedDescriptionKey: "The server answered \(status)."]
        )
    }

    /// The statuses the OpenCloud client handles, mapped to what Files acts
    /// on: `.notAuthenticated` puts a "sign in" affordance on the location,
    /// `.insufficientQuota` explains a failed upload, `.serverUnreachable`
    /// keeps a temporary outage from reading as the file being gone.
    /// Everything unmapped is transient for the reason above -- notably not
    /// the raw `ServerError`, which is not an `NSError` and would be
    /// flattened by the bridge on its way to the system.
    static func map(_ error: Error) -> Error {
        if error is SessionError { return NSFileProviderError(.notAuthenticated) }

        guard let server = error as? ServerError else { return error }

        switch server.status {
        case 404, 410:
            return NSFileProviderError(.noSuchItem)
        case 405, 412:
            // MKCOL on an existing collection, and a PUT refused by its
            // precondition: both are "something is already there".
            return NSFileProviderError(.filenameCollision)
        case 507:
            return NSFileProviderError(.insufficientQuota)
        case 502, 503, 504:
            return NSFileProviderError(.serverUnreachable)
        default:
            // 403/423 (authenticated but not permitted, someone else's lock)
            // and anything unmapped (400/409/500): all can clear without this
            // build changing, so none may claim to be permanent.
            return transient(server.status)
        }
    }
}
