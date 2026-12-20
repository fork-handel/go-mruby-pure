// Trimmed from targets/file-provider/API.swift: same URL building, auth-retry
// and upload logic, minus the PROPFIND/MKCOL/DELETE/MOVE operations this
// extension doesn't need. Speaks the same OpenCloud endpoints as
// `src/api/webdav.ts` and `src/api/graph.ts`.

import Foundation

enum API {
    struct Drive { let id: String; let name: String }

    // MARK: - URLs

    static func davURL(drive: String, path: String) throws -> URL {
        try url(path: "/dav/spaces/" + drive + normalize(path))
    }

    static func url(path: String) throws -> URL {
        let server = try Session.server()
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
    /// doesn't surface as a spurious upload failure.
    static func send(
        _ url: URL, method: String = "GET",
        headers: [String: String] = [:], body: Data? = nil
    ) async throws -> Data {
        for forceRefresh in [false, true] {
            var req = URLRequest(url: url)
            req.httpMethod = method
            req.httpBody = body
            for (k, v) in headers { req.setValue(v, forHTTPHeaderField: k) }
            req.setValue("Bearer \(try await Session.shared.token(forceRefresh: forceRefresh))",
                         forHTTPHeaderField: "Authorization")
            let (data, response) = try await URLSession.shared.data(for: req)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            if status == 401 && !forceRefresh { continue }
            guard (200..<300).contains(status) else { throw httpError(status) }
            return data
        }
        throw SessionError.signedOut
    }

    static func upload(_ url: URL, from file: URL) async throws {
        for forceRefresh in [false, true] {
            var req = URLRequest(url: url)
            req.httpMethod = "PUT"
            req.setValue("Bearer \(try await Session.shared.token(forceRefresh: forceRefresh))",
                         forHTTPHeaderField: "Authorization")
            let (_, response) = try await URLSession.shared.upload(for: req, fromFile: file)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            if status == 401 && !forceRefresh { continue }
            guard (200..<300).contains(status) else { throw httpError(status) }
            return
        }
        throw SessionError.signedOut
    }

    private static func httpError(_ status: Int) -> Error {
        if status == 401 || status == 403 { return SessionError.signedOut }
        return NSError(domain: NSURLErrorDomain, code: status)
    }

    // MARK: - Operations

    static func drives() async throws -> [Drive] {
        let data = try await send(try url(path: "/graph/v1.0/me/drives"))
        let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
        return ((json?["value"] as? [[String: Any]]) ?? []).compactMap {
            guard let id = $0["id"] as? String else { return nil }
            return Drive(id: id, name: ($0["name"] as? String) ?? id)
        }
    }
}
