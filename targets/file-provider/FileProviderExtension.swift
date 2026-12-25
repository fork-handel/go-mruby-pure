import FileProvider
import OSLog
import UniformTypeIdentifiers

/// OpenCloud in the iOS Files app. Backed directly by the same WebDAV + Graph
/// endpoints the React Native app uses (packages/core/client/rest);
/// credentials come from the shared keychain (see Session.swift), mirroring
/// the app's storage in packages/core/utils/credentials.ts.
///
/// ponytail: no local cache or upload queue — every read hits the server and
/// every write is a synchronous PUT, and the system materializes downloads
/// from `fetchContents` itself. Add a cache once offline access matters.
final class FileProviderExtension: NSObject, NSFileProviderReplicatedExtension {
    private let domain: NSFileProviderDomain
    /// The domain identifier is the account (the server URL;
    /// packages/core/managers/file_provider.ts registers one domain per
    /// signed-in server), so every request this instance makes is scoped
    /// to it.
    private let api: API

    required init(domain: NSFileProviderDomain) {
        self.domain = domain
        self.api = API(account: domain.identifier.rawValue)
        super.init()
        log.debug("plaat-fp init domain=\(domain.identifier.rawValue, privacy: .public) name=\(domain.displayName, privacy: .public)")
    }

    func invalidate() {}

    func enumerator(for containerItemIdentifier: NSFileProviderItemIdentifier,
                    request: NSFileProviderRequest) throws -> NSFileProviderEnumerator {
        Enumerator(container: containerItemIdentifier, api: api)
    }

    func item(for identifier: NSFileProviderItemIdentifier,
              request: NSFileProviderRequest,
              completionHandler: @escaping (NSFileProviderItem?, Error?) -> Void) -> Progress {
        run(completionHandler) {
            if identifier == .rootContainer || identifier == .workingSet {
                return Item.root(named: self.domain.displayName)
            }
            guard let id = ItemID(identifier) else { throw NSFileProviderError(.noSuchItem) }
            guard let entry = try await self.api.propfind(drive: id.drive, path: id.path, depth: 0).first else {
                throw NSFileProviderError(.noSuchItem)
            }
            return Item(id: id, entry: entry)
        }
    }

    func fetchContents(for itemIdentifier: NSFileProviderItemIdentifier,
                       version requestedVersion: NSFileProviderItemVersion?,
                       request: NSFileProviderRequest,
                       completionHandler: @escaping (URL?, NSFileProviderItem?, Error?) -> Void) -> Progress {
        run(completionHandler) {
            guard let id = ItemID(itemIdentifier) else { throw NSFileProviderError(.noSuchItem) }
            let file = try await self.api.download(try self.api.davURL(drive: id.drive, path: id.path))
            guard let entry = try await self.api.propfind(drive: id.drive, path: id.path, depth: 0).first else {
                throw NSFileProviderError(.noSuchItem)
            }
            return (file, Item(id: id, entry: entry))
        }
    }

    func createItem(basedOn itemTemplate: NSFileProviderItem,
                    fields: NSFileProviderItemFields,
                    contents url: URL?,
                    options: NSFileProviderCreateItemOptions = [],
                    request: NSFileProviderRequest,
                    completionHandler: @escaping (NSFileProviderItem?, NSFileProviderItemFields, Bool, Error?) -> Void) -> Progress {
        run(completionHandler) {
            guard itemTemplate.parentItemIdentifier != .rootContainer,
                  let parent = ItemID(itemTemplate.parentItemIdentifier) else {
                // Drives are created in the app, not in Files.app.
                throw NSError(domain: NSCocoaErrorDomain, code: NSFeatureUnsupportedError)
            }
            let id = parent.child(itemTemplate.filename)
            if itemTemplate.contentType == .folder {
                try await self.api.mkcol(drive: id.drive, path: id.path)
            } else {
                guard let url else { throw NSFileProviderError(.noSuchItem) }
                try await self.api.upload(try self.api.davURL(drive: id.drive, path: id.path), from: url)
            }
            return try await self.reload(id)
        }
    }

    func modifyItem(_ item: NSFileProviderItem,
                    baseVersion version: NSFileProviderItemVersion,
                    changedFields: NSFileProviderItemFields,
                    contents newContents: URL?,
                    options: NSFileProviderModifyItemOptions = [],
                    request: NSFileProviderRequest,
                    completionHandler: @escaping (NSFileProviderItem?, NSFileProviderItemFields, Bool, Error?) -> Void) -> Progress {
        run(completionHandler) {
            guard var id = ItemID(item.itemIdentifier) else { throw NSFileProviderError(.noSuchItem) }

            if !changedFields.intersection([.filename, .parentItemIdentifier]).isEmpty {
                guard let parent = ItemID(item.parentItemIdentifier) else {
                    throw NSError(domain: NSCocoaErrorDomain, code: NSFeatureUnsupportedError)
                }
                // WebDAV MOVE cannot cross drives; a cross-drive move is a
                // copy + delete the app does not do yet.
                guard parent.drive == id.drive else {
                    throw NSError(domain: NSCocoaErrorDomain, code: NSFeatureUnsupportedError)
                }
                let destination = parent.child(item.filename)
                try await self.api.move(drive: id.drive, from: id.path, to: destination.path)
                id = destination
            }

            if changedFields.contains(.contents), let newContents {
                try await self.api.upload(try self.api.davURL(drive: id.drive, path: id.path), from: newContents)
            }
            return try await self.reload(id)
        }
    }

    func deleteItem(identifier: NSFileProviderItemIdentifier,
                    baseVersion version: NSFileProviderItemVersion,
                    options: NSFileProviderDeleteItemOptions = [],
                    request: NSFileProviderRequest,
                    completionHandler: @escaping (Error?) -> Void) -> Progress {
        run({ (_: Void?, error: Error?) in completionHandler(error) }) {
            guard let id = ItemID(identifier), !id.isDriveRoot else {
                throw NSError(domain: NSCocoaErrorDomain, code: NSFeatureUnsupportedError)
            }
            try await self.api.delete(drive: id.drive, path: id.path)
        }
    }

    // MARK: - Plumbing

    private func reload(_ id: ItemID) async throws -> Item {
        guard let entry = try await self.api.propfind(drive: id.drive, path: id.path, depth: 0).first else {
            throw NSFileProviderError(.noSuchItem)
        }
        return Item(id: id, entry: entry)
    }

    /// Runs `work` on a cancellable Progress and adapts it to the callback
    /// shapes `NSFileProviderReplicatedExtension` asks for.
    private func run<T>(_ completion: @escaping (T?, Error?) -> Void,
                        _ work: @escaping () async throws -> T) -> Progress {
        let progress = Progress(totalUnitCount: 1)
        let task = Task {
            do {
                let value = try await work()
                progress.completedUnitCount = 1
                completion(value, nil)
            } catch {
                completion(nil, Errors.map(error))
            }
        }
        progress.cancellationHandler = { task.cancel() }
        return progress
    }

    private func run(_ completion: @escaping (URL?, NSFileProviderItem?, Error?) -> Void,
                     _ work: @escaping () async throws -> (URL, Item)) -> Progress {
        run({ (pair: (URL, Item)?, error: Error?) in
            completion(pair?.0, pair?.1, error)
        }, work)
    }

    private func run(_ completion: @escaping (NSFileProviderItem?, NSFileProviderItemFields, Bool, Error?) -> Void,
                     _ work: @escaping () async throws -> Item) -> Progress {
        run({ (item: Item?, error: Error?) in
            completion(item, [], false, error)
        }, work)
    }
}
