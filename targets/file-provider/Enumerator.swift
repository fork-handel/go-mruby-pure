import FileProvider
import OSLog

/// One shot per enumeration: the provider root lists drives, every other
/// container is a PROPFIND with Depth 1.
///
/// ponytail: no sync anchor, so Files.app refreshes by re-enumerating rather
/// than streaming changes. Wire `enumerateChanges` to the OpenCloud sync API
/// (and `signalEnumerator` from a push notification) when that gets too slow.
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

    func currentSyncAnchor(completionHandler: @escaping (NSFileProviderSyncAnchor?) -> Void) {
        completionHandler(nil)
    }

    func children(of container: NSFileProviderItemIdentifier) async throws -> [Item] {
        // The working set is what stays available offline; nothing is pinned.
        if container == .workingSet { return [] }

        if container == .rootContainer {
            return try await api.drives().map { drive in
                var entry = API.Entry()
                entry.isFolder = true
                return Item(id: ItemID(drive: drive.id, path: "/"), entry: entry, displayName: drive.name)
            }
        }

        guard let id = ItemID(container) else { throw NSFileProviderError(.noSuchItem) }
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

    /// The statuses OpenCloud's own client handles, from its File Provider and
    /// OCHTTPStatus.h, mapped to what Files acts on: `.notAuthenticated` puts
    /// a "sign in" affordance on the location, `.insufficientQuota` explains a
    /// failed upload, `.serverUnreachable` keeps a temporary outage from
    /// reading as the file being gone.
    static func map(_ error: Error) -> Error {
        if error is SessionError { return NSFileProviderError(.notAuthenticated) }

        guard let server = error as? ServerError else { return error }

        switch server.status {
        case 404, 410:
            return NSFileProviderError(.noSuchItem)
        case 405, 412:
            // MKCOL on an existing collection, and a PUT refused by its
            // precondition: both are "something is already there". OpenCloud
            // treats each as a collision (FileProviderExtension.m).
            return NSFileProviderError(.filenameCollision)
        case 507:
            // OCHTTPStatusCodeINSUFFICIENT_STORAGE.
            return NSFileProviderError(.insufficientQuota)
        case 502, 503, 504:
            return NSFileProviderError(.serverUnreachable)
        case 403, 423:
            // Authenticated but not permitted, and someone else holding a
            // WebDAV lock. Both can clear without this build changing, so
            // neither may claim to be permanent.
            return transient(server.status)
        default:
            return error
        }
    }
}
