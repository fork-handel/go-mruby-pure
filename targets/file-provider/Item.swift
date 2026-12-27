import FileProvider
import UniformTypeIdentifiers

/// Item identifiers are `<driveId>|<path>`; the drive root is `<driveId>|/`.
/// Path segments are escaped in the identifier (`%` -> `%25`, `|` -> `%7C`)
/// so a file name containing either cannot corrupt the parse; `path` itself
/// is always kept decoded, which is what DAV URLs are built from.
struct ItemID {
    let drive: String
    let path: String

    init(drive: String, path: String) {
        self.drive = drive
        self.path = API.normalize(path)
    }

    init?(drive: String, identifierPath: String) {
        self.init(drive: drive, path: Self.unescape(identifierPath))
    }

    init?(_ identifier: NSFileProviderItemIdentifier) {
        let parts = identifier.rawValue.split(separator: "|", maxSplits: 1).map(String.init)
        guard parts.count == 2 else { return nil }
        self.init(drive: parts[0], identifierPath: parts[1])
    }

    var identifier: NSFileProviderItemIdentifier {
        .init(rawValue: "\(drive)|\(Self.escape(path))")
    }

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

    private static func escape(_ path: String) -> String {
        path.split(separator: "/", omittingEmptySubsequences: false).map { segment in
            String(segment)
                .replacingOccurrences(of: "%", with: "%25")
                .replacingOccurrences(of: "|", with: "%7C")
        }.joined(separator: "/")
    }

    private static func unescape(_ path: String) -> String {
        path.split(separator: "/", omittingEmptySubsequences: false).map { segment in
            // %7C first: an escaped literal "%7C" in a name arrives as
            // "%257C", which contains no "%7C" substring, so this order
            // cannot corrupt it.
            String(segment)
                .replacingOccurrences(of: "%7C", with: "|")
                .replacingOccurrences(of: "%25", with: "%")
        }.joined(separator: "/")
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
    /// `oc:permissions`, the flag string the server grants on this item;
    /// empty when unreported.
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

    /// `eTag_:_fileID`, as the OpenCloud client's OCItem composes it. The
    /// etag alone repeats across a delete-and-replace at the same path, and
    /// the system treats a repeated version as "unchanged".
    var itemVersion: NSFileProviderItemVersion {
        let stamp = fileId.map { "\(version)_:_\($0)" } ?? version
        let data = Data(stamp.utf8)
        return NSFileProviderItemVersion(contentVersion: data, metadataVersion: Data("\(stamp)|\(filename)|\(size)|\(permissions)|\(isFolder)".utf8))
    }

    /// `oc:permissions` codes: "W" write content, "C" create child,
    /// "K" create folder, "D" delete, "N" rename, "V" move. Anything the
    /// server did not grant must not be offered, or Files lets the user try
    /// and the server refuses.
    private func granted(_ code: Character) -> Bool { permissions.contains(code) }

    var capabilities: NSFileProviderItemCapabilities {
        // The provider root and the drive roots exist server-side; they can
        // be listed and written into, but not renamed, moved or deleted.
        let fixed = itemIdentifier == .rootContainer || ItemID(itemIdentifier)?.isDriveRoot == true
        if itemIdentifier == .rootContainer { return [.allowsContentEnumerating, .allowsReading] }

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
