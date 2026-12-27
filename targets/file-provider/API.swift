import Foundation
import OSLog

/// The same OpenCloud endpoints the app speaks from
/// packages/core/client/rest (WebDAV under /dav/spaces, Graph under
/// /graph/v1.0), in Swift, for the File Provider extension.
/// Account-scoped: a File Provider instance serves one domain, and the domain
/// identifier is the account (the server URL), so every request goes to that
/// account's server with that account's token (see Session.swift).
struct API {
    let account: String
    private var session: Session { get async { await Session.instance(for: account) } }

    struct Drive { let id: String; let name: String }

    /// A parsed `<d:response>` from a PROPFIND multistatus.
    struct Entry {
        var href = ""
        var isFolder = false
        var size: Int64 = 0
        var modified: Date?
        var mime: String?
        var etag: String?
        /// `oc:permissions`, the flag string the server grants on this item.
        var permissions = ""
        /// `oc:fileid` -- stable across a rename, unlike the path.
        var fileId: String?
    }

    // MARK: - URLs

    func davURL(drive: String, path: String) throws -> URL {
        try self.url(path: "/dav/spaces/" + drive + Self.normalize(path))
    }

    func url(path: String) throws -> URL {
        let server = try Session.server(for: account)
        guard var comps = URLComponents(string: server) else { throw SessionError.signedOut }
        // The path setter percent-encodes for us.
        comps.path = comps.path + path
        guard let url = comps.url else { throw SessionError.signedOut }
        return url
    }

    /// Leading slash, no trailing slash (except for the root itself).
    static func normalize(_ path: String) -> String {
        let trimmed = path.hasSuffix("/") && path != "/" ? String(path.dropLast()) : path
        return trimmed.hasPrefix("/") ? trimmed : "/" + trimmed
    }

    // MARK: - Requests

    /// One retry with a force-refreshed token, so an expired access token
    /// doesn't surface in Files.app as a spurious failure.
    func send(
        _ url: URL, method: String = "GET",
        headers: [String: String] = [:], body: Data? = nil
    ) async throws -> Data {
        for forceRefresh in [false, true] {
            var req = URLRequest(url: url)
            req.httpMethod = method
            req.httpBody = body
            for (k, v) in headers { req.setValue(v, forHTTPHeaderField: k) }
            req.setValue("Bearer \(try await session.token(forceRefresh: forceRefresh))",
                         forHTTPHeaderField: "Authorization")
            let (data, response) = try await URLSession.shared.data(for: req)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            log.debug("plaat-fp \(method, privacy: .public) \(url.path, privacy: .private) -> \(status, privacy: .public)")
            if status == 401 && !forceRefresh { continue }
            guard (200..<300).contains(status) else { throw Self.httpError(status) }
            return data
        }
        throw SessionError.signedOut
    }

    /// Downloads to a temporary file the caller takes ownership of.
    func download(_ url: URL) async throws -> URL {
        for forceRefresh in [false, true] {
            var req = URLRequest(url: url)
            req.setValue("Bearer \(try await session.token(forceRefresh: forceRefresh))",
                         forHTTPHeaderField: "Authorization")
            let (temp, response) = try await URLSession.shared.download(for: req)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            if status == 401 && !forceRefresh {
                try? FileManager.default.removeItem(at: temp)
                continue
            }
            guard (200..<300).contains(status) else {
                try? FileManager.default.removeItem(at: temp)
                throw Self.httpError(status)
            }
            return temp
        }
        throw SessionError.signedOut
    }

    func upload(_ url: URL, from file: URL) async throws {
        for forceRefresh in [false, true] {
            var req = URLRequest(url: url)
            req.httpMethod = "PUT"
            req.setValue("Bearer \(try await session.token(forceRefresh: forceRefresh))",
                         forHTTPHeaderField: "Authorization")
            let (_, response) = try await URLSession.shared.upload(for: req, fromFile: file)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            if status == 401 && !forceRefresh { continue }
            guard (200..<300).contains(status) else { throw Self.httpError(status) }
            return
        }
        throw SessionError.signedOut
    }

    /// The status is carried through so the operation that made the request can
    /// act on it -- a 405 from MKCOL and a 412 from PUT both mean "already
    /// there", which only the caller can turn into a collision.
    ///
    /// 403 is deliberately not a session error: it means authenticated but not
    /// permitted, and reporting it as one puts a spurious "sign in" in Files.
    private static func httpError(_ status: Int) -> Error {
        if status == 401 { return SessionError.signedOut }
        return ServerError(status: status)
    }

    // MARK: - Operations

    /// `/me/drives` answers with more than the spaces a file browser should
    /// show at its root: "Shares" is a virtual drive that aggregates incoming
    /// shares, and every individual share is a mountpoint drive of its own --
    /// listing those alongside it shows each share twice, once at the root and
    /// once inside Shares.
    private static let rootDriveTypes = ["personal", "project"]

    func drives() async throws -> [Drive] {
        let data = try await send(try self.url(path: "/graph/v1.0/me/drives"))
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        guard let all = json?["value"] as? [[String: Any]], json?["@odata.nextLink"] == nil else { throw URLError(.cannotParseResponse) }

        log.debug("plaat-fp drives: \(all.map { "\($0["name"] as? String ?? "?"):\($0["driveType"] as? String ?? "?")" }.joined(separator: " "), privacy: .private)")

        return all.compactMap {
            guard let id = $0["id"] as? String,
                  Self.rootDriveTypes.contains(($0["driveType"] as? String) ?? "")
            else { return nil }
            return Drive(id: id, name: ($0["name"] as? String) ?? id)
        }
    }

    /// `depth` 0 for the item itself, 1 for it plus its children.
    func propfind(drive: String, path: String, depth: Int) async throws -> [Entry] {
        let props = """
        <oc:permissions/><oc:size/><oc:fileid/><d:getcontentlength/>\
        <d:getcontenttype/><d:getlastmodified/><d:getetag/><d:resourcetype/>
        """
        let data = try await send(
            try davURL(drive: drive, path: path),
            method: "PROPFIND",
            headers: ["Depth": String(depth), "Content-Type": "application/xml"],
            body: Data("""
            <?xml version="1.0"?><d:propfind xmlns:d="DAV:" \
            xmlns:oc="http://owncloud.org/ns"><d:prop>\(props)</d:prop></d:propfind>
            """.utf8)
        )
        return try PropfindParser.parse(data)
    }

    func mkcol(drive: String, path: String) async throws {
        _ = try await send(try davURL(drive: drive, path: path), method: "MKCOL")
    }

    func delete(drive: String, path: String) async throws {
        _ = try await send(try davURL(drive: drive, path: path), method: "DELETE")
    }

    func move(drive: String, from: String, to: String) async throws {
        let destination = try davURL(drive: drive, path: to).absoluteString
        _ = try await send(try davURL(drive: drive, path: from), method: "MOVE",
                           headers: ["Destination": destination, "Overwrite": "F"])
    }
}
