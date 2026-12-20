import FileProvider
import UniformTypeIdentifiers

/// Item identifiers are `<driveId>|<path>`; the drive root is `<driveId>|/`.
/// The provider root lists the user's drives (personal, spaces, mounted shares).
struct ItemID {
    let drive: String
    let path: String

    init(drive: String, path: String) {
        self.drive = drive
        self.path = API.normalize(path)
    }

    init?(_ identifier: NSFileProviderItemIdentifier) {
        let parts = identifier.rawValue.split(separator: "|", maxSplits: 1).map(String.init)
        guard parts.count == 2 else { return nil }
        self.init(drive: parts[0], path: parts[1])
    }

    var identifier: NSFileProviderItemIdentifier { .init(rawValue: "\(drive)|\(path)") }
    var isDriveRoot: Bool { path == "/" }
    var name: String { isDriveRoot ? drive : String(path.split(separator: "/").last ?? "") }

    var parent: NSFileProviderItemIdentifier {
        if isDriveRoot { return .rootContainer }
        let up = path.split(separator: "/").dropLast().joined(separator: "/")
        return ItemID(drive: drive, path: "/" + up).identifier
    }

    func child(_ name: String) -> ItemID {
        ItemID(drive: drive, path: (path == "/" ? "" : path) + "/" + name)
    }
}

final class Item: NSObject, NSFileProviderItem {
    let itemIdentifier: NSFileProviderItemIdentifier
    let parentItemIdentifier: NSFileProviderItemIdentifier
    let filename: String
    let isFolder: Bool
    let size: Int64
    let modified: Date?
    let version: String

    private let mime: String?
    /// `oc:permissions` as the server reported it; empty when unreported.
    private let permissions: String
    private let fileId: String?

    convenience init(id: ItemID, entry: API.Entry, displayName: String? = nil) {
        self.init(identifier: id.identifier, parent: id.parent, entry: entry,
                  displayName: displayName ?? id.name)
    }

    private init(identifier: NSFileProviderItemIdentifier,
                 parent: NSFileProviderItemIdentifier,
                 entry: API.Entry, displayName: String) {
        itemIdentifier = identifier
        parentItemIdentifier = parent
        filename = displayName
        isFolder = entry.isFolder
        size = entry.size
        modified = entry.modified
        mime = entry.mime
        permissions = entry.permissions
        fileId = entry.fileId
        version = entry.etag ?? "\(entry.size)-\(entry.modified?.timeIntervalSince1970 ?? 0)"
        super.init()
    }

    /// The provider root itself, which is a folder containing the drives.
    static func root(named name: String) -> Item {
        var entry = API.Entry()
        entry.isFolder = true
        return Item(identifier: .rootContainer, parent: .rootContainer,
                    entry: entry, displayName: name)
    }

    var contentType: UTType {
        if isFolder { return .folder }
        if let mime, let type = UTType(mimeType: mime) { return type }
        return UTType(filenameExtension: (filename as NSString).pathExtension) ?? .data
    }

    var documentSize: NSNumber? { isFolder ? nil : NSNumber(value: size) }
    var contentModificationDate: Date? { modified }
    var creationDate: Date? { modified }

    /// `eTag_:_fileID`, as OCItem+FileProviderItem.m:258 composes it. The
    /// etag alone repeats across a delete-and-replace at the same path, and
    /// the system treats a repeated version as "unchanged".
    var itemVersion: NSFileProviderItemVersion {
        let stamp = fileId.map { "\(version)_:_\($0)" } ?? version
        let data = Data(stamp.utf8)
        return NSFileProviderItemVersion(contentVersion: data, metadataVersion: data)
    }

    /// `oc:permissions` codes, from OCItem.h:55 -- "W" write file content,
    /// "C" create file in folder, "K" create folder, "D" delete, "N" rename,
    /// "V" move. Anything the server did not grant must not be offered, or
    /// Files lets the user try and the server refuses.
    private func granted(_ code: Character) -> Bool { permissions.contains(code) }

    var capabilities: NSFileProviderItemCapabilities {
        // The provider root and the drive roots exist server-side; they can be
        // listed and written into, but not renamed, moved or deleted.
        let fixed = itemIdentifier == .rootContainer || ItemID(itemIdentifier)?.isDriveRoot == true

        // A listing that carried no permissions at all predates this, or came
        // from an endpoint that does not report them; assume the server will
        // arbitrate rather than hiding every action.
        let unknown = permissions.isEmpty

        if isFolder {
            var caps: NSFileProviderItemCapabilities = [.allowsContentEnumerating, .allowsReading]
            if unknown || granted("C") || granted("K") { caps.insert(.allowsAddingSubItems) }
            if fixed { return caps }
            if unknown || granted("D") { caps.insert(.allowsDeleting) }
            if unknown || granted("N") { caps.insert(.allowsRenaming) }
            if unknown || granted("V") { caps.insert(.allowsReparenting) }
            return caps
        }

        var caps: NSFileProviderItemCapabilities = [.allowsReading]
        if unknown || granted("W") { caps.insert(.allowsWriting) }
        if unknown || granted("D") { caps.insert(.allowsDeleting) }
        if unknown || granted("N") { caps.insert(.allowsRenaming) }
        if unknown || granted("V") { caps.insert(.allowsReparenting) }
        return caps
    }
}
