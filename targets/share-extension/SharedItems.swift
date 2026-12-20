// Pulls the files/images/URLs/text handed to the extension by the host app
// out of its `NSExtensionContext` and onto disk, so `API.upload` (which PUTs
// from a file URL) has something to read. Mirrors the item-provider handling
// in opencloud-ios's ShareExtensionViewController, simplified to "write
// everything to a temp file".

import Foundation
import UniformTypeIdentifiers
#if canImport(UIKit)
import UIKit
#endif

enum SharedItems {
    /// Every attachment across every input item, each copied/written to a
    /// unique temp file. Throws `SessionError.signedOut` — reused here as a
    /// generic "nothing to upload" — if none could be read.
    static func extract(from context: NSExtensionContext?) async throws -> [URL] {
        var files: [URL] = []
        let items = context?.inputItems as? [NSExtensionItem] ?? []
        for item in items {
            for provider in item.attachments ?? [] {
                if let file = try await load(provider) { files.append(file) }
            }
        }
        guard !files.isEmpty else { throw SessionError.signedOut }
        return files
    }

    private static func load(_ provider: NSItemProvider) async throws -> URL? {
        for type in [UTType.fileURL, UTType.image, UTType.url, UTType.plainText] {
            guard provider.hasItemConformingToTypeIdentifier(type.identifier) else { continue }
            let value = try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<NSSecureCoding?, Error>) in
                provider.loadItem(forTypeIdentifier: type.identifier, options: nil) { item, error in
                    if let error { continuation.resume(throwing: error) } else { continuation.resume(returning: item) }
                }
            }
            if let file = try handle(value) { return file }
        }
        return nil
    }

    private static func handle(_ value: NSSecureCoding?) throws -> URL? {
        switch value {
        case let url as URL where url.isFileURL:
            return try copy(url, name: url.lastPathComponent)
        case let url as URL:
            // A web URL, not a local file - save the link itself as text.
            return try write(Data(url.absoluteString.utf8), name: "Link-\(shortID()).webloc.txt")
        #if canImport(UIKit)
        case let image as UIImage:
            guard let data = image.jpegData(compressionQuality: 0.9) else { return nil }
            return try write(data, name: "Image-\(shortID()).jpg")
        #endif
        case let text as String:
            return try write(Data(text.utf8), name: "Shared-\(shortID()).txt")
        default:
            return nil
        }
    }

    private static func shortID() -> String { String(UUID().uuidString.prefix(8)) }

    private static func copy(_ source: URL, name: String) throws -> URL {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let dest = dir.appendingPathComponent(name)
        try FileManager.default.copyItem(at: source, to: dest)
        return dest
    }

    private static func write(_ data: Data, name: String) throws -> URL {
        let dest = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        try data.write(to: dest)
        return dest
    }
}
