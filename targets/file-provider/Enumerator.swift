import CryptoKit
import FileProvider
import Foundation
import OSLog

final class Enumerator: NSObject, NSFileProviderEnumerator {
    private let container: NSFileProviderItemIdentifier
    private let api: API

    init(container: NSFileProviderItemIdentifier, api: API) {
        self.container = container
        self.api = api
    }


    private let lock = NSLock()
    private var tasks: [UUID: Task<Void, Never>] = [:]
    private var invalidated = false
    private var baseline: NSFileProviderSyncAnchor?

    private var kind: String {
        container == .workingSet ? "working" : container == .rootContainer ? "root" : "directory"
    }

    private var scope: String {
        Snapshot.key(api.account + "\0" + container.rawValue)
    }

    private var latestAnchorKey: String { "anchor.latest." + scope }

    private func remember(_ anchor: NSFileProviderSyncAnchor) {
        lock.withLock { baseline = anchor }
        UserDefaults.standard.set(anchor.rawValue.base64EncodedString(), forKey: latestAnchorKey)
    }

    private func latestAnchor() -> NSFileProviderSyncAnchor? {
        if let baseline = lock.withLock({ baseline }) { return baseline }
        guard let raw = UserDefaults.standard.string(forKey: latestAnchorKey),
              let data = Data(base64Encoded: raw) else { return nil }
        return NSFileProviderSyncAnchor(data)
    }

    func invalidate() {
        let pending = lock.withLock {
            invalidated = true
            return Array(tasks.values)
        }
        pending.forEach { $0.cancel() }
    }

    private func run(_ failure: @escaping (Error) -> Void, operation: @escaping () async throws -> Void) {
        let id = UUID()
        lock.withLock {
            tasks[id] = Task {
                defer { lock.withLock { tasks[id] = nil } }
                do {
                    if lock.withLock({ invalidated }) { throw CancellationError() }
                    try await operation()
                } catch {
                    let mapped = error is CancellationError ? URLError(.cancelled) : Errors.map(error)
                    let ns = mapped as NSError
                    log.error("plaat-fp \(self.kind, privacy: .public) failed \(ns.domain, privacy: .public) \(ns.code)")
                    failure(mapped)
                }
            }
        }
    }

    func enumerateItems(for observer: NSFileProviderEnumerationObserver, startingAt page: NSFileProviderPage) {
        run(observer.finishEnumeratingWithError) { [self] in
            let listing = try await listScope()
            let anchor = try await Snapshot.shared.save(listing.versions, scope: scope)
            try Task.checkCancellation()
            remember(anchor)
            log.info("plaat-fp items \(self.kind, privacy: .public) count=\(listing.items.count) anchor=\(anchor.rawValue.base64EncodedString(), privacy: .public)")
            observer.didEnumerate(listing.items)
            observer.finishEnumerating(upTo: nil)
        }
    }

    func enumerateChanges(for observer: NSFileProviderChangeObserver, from anchor: NSFileProviderSyncAnchor) {
        log.info("plaat-fp changes requested \(self.kind, privacy: .public) anchor=\(anchor.rawValue.base64EncodedString(), privacy: .public)")
        run(observer.finishEnumeratingWithError) { [self] in
            let old = try await Snapshot.shared.load(anchor, scope: scope)
            let listing = try await listScope()
            let changed = listing.items.filter {
                let key = $0.itemIdentifier.rawValue
                return old[key] != listing.versions[key]
            }
            // Evicting a directory from the recent list is not a remote deletion.
            let removed = old.keys.compactMap { key -> NSFileProviderItemIdentifier? in
                let identifier = NSFileProviderItemIdentifier(rawValue: key)
                guard listing.versions[key] == nil, let parent = ItemID(identifier)?.parent,
                      listing.parents.contains(parent) else { return nil }
                return identifier
            }
            let next = try await Snapshot.shared.save(listing.versions, scope: scope)
            try Task.checkCancellation()
            remember(next)
            log.info("plaat-fp changes \(self.kind, privacy: .public) updates=\(changed.count) deletes=\(removed.count)")
            if !changed.isEmpty { observer.didUpdate(changed) }
            if !removed.isEmpty { observer.didDeleteItems(withIdentifiers: removed) }
            observer.finishEnumeratingChanges(upTo: next, moreComing: false)
        }
    }

    func currentSyncAnchor(completionHandler: @escaping (NSFileProviderSyncAnchor?) -> Void) {
        // Prefer the last anchor we issued so restarts can resume incrementally.
        let anchor = latestAnchor() ?? Snapshot.empty(scope)
        log.debug("plaat-fp anchor \(self.kind, privacy: .public) persisted=\(self.latestAnchor() != nil)")
        completionHandler(anchor)
    }

    private struct Listing {
        var items: [Item] = []
        var parents: Set<NSFileProviderItemIdentifier> = []
        var versions: [String: String] = [:]

        mutating func append(_ children: [Item], of parent: NSFileProviderItemIdentifier) {
            parents.insert(parent)
            for item in children {
                let key = item.itemIdentifier.rawValue
                guard versions[key] == nil else { continue }
                versions[key] = item.itemVersion.metadataVersion.base64EncodedString()
                items.append(item)
            }
        }
    }

    private func listScope() async throws -> Listing {
        var listing = Listing()
        let recentKey = "recent." + Snapshot.key(api.account)
        if container == .workingSet || container == .rootContainer {
            let drives = try await driveItems()
            listing.append(drives, of: .rootContainer)
            if container == .workingSet {
                let available = Set(drives.compactMap { ItemID($0.itemIdentifier)?.drive })
                for raw in await Snapshot.shared.recent(recentKey) {
                    try Task.checkCancellation()
                    let identifier = NSFileProviderItemIdentifier(rawValue: raw)
                    guard let id = ItemID(identifier), available.contains(id.drive) else { continue }
                    do {
                        listing.append(try await listFolder(id), of: identifier)
                    } catch let error as ServerError where [403, 404, 410].contains(error.status) {
                        // An inaccessible folder cannot establish that its children were deleted.
                        continue
                    }
                }
            }
        } else {
            guard let id = ItemID(container) else { throw NSFileProviderError(.noSuchItem) }
            listing.append(try await listFolder(id), of: container)
            await Snapshot.shared.visit(container.rawValue, key: recentKey)
        }
        return listing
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

    /// Last path segment of the (percent-encoded) href.
    private static func name(of entry: API.Entry) -> String? {
        let href = entry.href.removingPercentEncoding ?? entry.href
        let name = href.split(separator: "/").last.map(String.init)
        return (name?.isEmpty == false) ? name : nil
    }
}


/// Immutable, scope-specific snapshots allow retries even after a process restart.
/// Cache eviction causes a fresh enumeration, never an inferred mass deletion.
private actor Snapshot {
    static let shared = Snapshot()
    typealias Versions = [String: String]

    static func key(_ value: String) -> String {
        SHA256.hash(data: Data(value.utf8)).map { String(format: "%02x", $0) }.joined()
    }

    static func empty(_ scope: String) -> NSFileProviderSyncAnchor {
        NSFileProviderSyncAnchor(Data(scope.utf8))
    }

    func recent(_ key: String) -> [String] {
        UserDefaults.standard.stringArray(forKey: key) ?? []
    }

    func visit(_ folder: String, key: String) {
        let others = recent(key).filter { $0 != folder }
        UserDefaults.standard.set([folder] + others.prefix(3), forKey: key)
    }

    private func directory(_ scope: String) -> URL {
        URL.cachesDirectory.appending(path: "enumeration/" + scope)
    }

    func load(_ anchor: NSFileProviderSyncAnchor, scope: String) throws -> Versions {
        if anchor == Self.empty(scope) { return [:] }
        let key = Self.key(anchor.rawValue.base64EncodedString())
        let url = directory(scope).appending(path: key)
        guard let data = try? Data(contentsOf: url),
              let versions = try? JSONDecoder().decode(Versions.self, from: data)
        else { throw NSFileProviderError(.syncAnchorExpired) }
        return versions
    }

    func save(_ versions: Versions, scope: String) throws -> NSFileProviderSyncAnchor {
        try Task.checkCancellation()
        if versions.isEmpty { return Self.empty(scope) }
        let encoder = JSONEncoder()
        encoder.outputFormatting = .sortedKeys
        let data = try encoder.encode(versions)
        let anchor = NSFileProviderSyncAnchor(Data(SHA256.hash(data: Data(scope.utf8) + data)))
        let dir = directory(scope)
        let fm = FileManager.default
        try fm.createDirectory(at: dir, withIntermediateDirectories: true)
        let url = dir.appending(path: Self.key(anchor.rawValue.base64EncodedString()))
        try data.write(to: url, options: .atomic)
        let files = try fm.contentsOfDirectory(at: dir, includingPropertiesForKeys: [.contentModificationDateKey])
        func date(_ url: URL) -> Date {
            (try? url.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate) ?? .distantPast
        }
        for file in files.filter({ $0 != url }).sorted(by: { date($0) > date($1) }).dropFirst(3) {
            try? fm.removeItem(at: file)
        }
        return anchor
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
