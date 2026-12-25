import Foundation
import OSLog
import Security

/// Server URL + OIDC tokens, shared with the app. The extension refreshes the
/// access token itself so Files.app keeps working while the app is not
/// running.
///
/// This reads exactly what the app writes today
/// (`packages/core/utils/credentials.ts`, Mattermost-style storage):
///   - access token: an *internet password* item whose server is the server
///     URL, password (and account) the bare token;
///   - OIDC fields: a *generic password* item, service
///     `oidc-credentials::<serverUrl>`, account the server URL, password a
///     JSON blob `{refreshToken, expiresAt, clientId}` (expiresAt in epoch ms).
/// Rotated tokens are written back in the same formats, so the app's next
/// keychain read adopts them; the app also mirrors the non-secret server URL
/// here into the App Group defaults (`packages/core/managers/file_provider.ts`).
///
/// Keep these identifiers in sync with `com.apple.security.application-groups`
/// and `keychain-access-groups` (targets/file-provider/expo-target.config.js),
/// `APP_GROUP`/`KEYCHAIN_ACCESS_GROUP` in packages/core/constants, and the
/// storage layout in credentials.ts.

let appGroup = "group.fm.plaat.app"
let keychainAccessGroup = "A79KWU5V46.fm.plaat.shared"
let oidcServicePrefix = "oidc-credentials::"

/// Failures log at `.error`; everything else at `.debug`, which os_log does
/// not persist unless something is listening -- so the browsing trail costs
/// nothing and leaks nothing when nobody is watching. Values are `%{public}`
/// on purpose (see the expo-dev skill): watch with idevicesyslog, grep
/// "plaat-fp".
let log = Logger(subsystem: "fm.plaat.app.file-provider", category: "plaat-fp")

enum SharedKeychain {
    /// The access token: password of the server's internet-password item.
    static func accessToken(forServer server: String) -> String? {
        string(query: [
            kSecClass as String: kSecClassInternetPassword,
            kSecAttrServer as String: server,
            kSecAttrAccessGroup as String: keychainAccessGroup,
            kSecAttrSynchronizable as String: kCFBooleanFalse,
        ])
    }

    /// The OIDC blob: password of the `oidc-credentials::<server>` generic item.
    static func oidcBlob(forServer server: String) -> String? {
        string(query: [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: oidcServicePrefix + server,
            kSecAttrAccount as String: server,
            kSecAttrAccessGroup as String: keychainAccessGroup,
            kSecAttrSynchronizable as String: kCFBooleanFalse,
        ])
    }

    private static func string(query: [String: Any]) -> String? {
        var q = query
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        q[kSecUseAuthenticationUI as String] = kSecUseAuthenticationUIFail

        var item: CFTypeRef?
        let status = SecItemCopyMatching(q as CFDictionary, &item)
        guard status == errSecSuccess, let data = item as? Data,
              let value = String(data: data, encoding: .utf8) else {
            // -25300 is errSecItemNotFound; -34018 is a missing entitlement,
            // a different bug entirely. Log the status, not the value.
            let cls = query[kSecClass as String] as? String ?? "?"
            log.error("plaat-fp keychain miss class=\(cls, privacy: .public) status=\(status, privacy: .public)")
            return nil
        }
        return value
    }

    /// Mirror the app's write: password *and* account both carry the token
    /// (the app's reader derives its user id from the account's last
    /// comma-separated part, so account must stay the token, not a user id).
    static func setAccessToken(_ token: String, forServer server: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassInternetPassword,
            kSecAttrServer as String: server,
            kSecAttrAccessGroup as String: keychainAccessGroup,
            kSecAttrSynchronizable as String: kCFBooleanFalse,
        ]
        let attributes: [String: Any] = [
            kSecValueData as String: Data(token.utf8),
            kSecAttrAccount as String: token,
        ]
        if SecItemUpdate(query as CFDictionary, attributes as CFDictionary) == errSecSuccess {
            return
        }
        var add = query
        add[kSecAttrAccount as String] = token
        add[kSecValueData as String] = Data(token.utf8)
        add[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        let status = SecItemAdd(add as CFDictionary, nil)
        if status != errSecSuccess && status != errSecDuplicateItem {
            log.error("plaat-fp keychain add token failed status=\(status, privacy: .public)")
        }
    }

    static func setOidcBlob(_ blob: String, forServer server: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: oidcServicePrefix + server,
            kSecAttrAccount as String: server,
            kSecAttrAccessGroup as String: keychainAccessGroup,
            kSecAttrSynchronizable as String: kCFBooleanFalse,
        ]
        let attributes: [String: Any] = [kSecValueData as String: Data(blob.utf8)]
        if SecItemUpdate(query as CFDictionary, attributes as CFDictionary) == errSecSuccess {
            return
        }
        var add = query
        add[kSecValueData as String] = Data(blob.utf8)
        add[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        let status = SecItemAdd(add as CFDictionary, nil)
        if status != errSecSuccess && status != errSecDuplicateItem {
            log.error("plaat-fp keychain add oidc failed status=\(status, privacy: .public)")
        }
    }
}

struct Credentials {
    var server: String
    var accessToken: String
    var refreshToken: String
    /// Epoch ms, matching `expiresAt` in credentials.ts.
    var expiresAt: Double
    var clientId: String
}

enum SessionError: Error { case signedOut }

/// One per account (server URL — the File Provider domain identifier is the
/// account, registered per signed-in server by
/// packages/core/managers/file_provider.ts). The system runs an extension
/// instance per domain, so a shared singleton would serve whichever server
/// the app was last on rather than the one being browsed.
actor Session {
    let accountId: String

    private static let registry = Registry()
    private let defaults = UserDefaults(suiteName: appGroup)
    private var tokenEndpoint: URL?

    init(accountId: String) {
        self.accountId = accountId
    }

    static func instance(for accountId: String) async -> Session {
        await registry.session(for: accountId)
    }

    private actor Registry {
        private var sessions: [String: Session] = [:]
        func session(for id: String) -> Session {
            if let existing = sessions[id] { return existing }
            let made = Session(accountId: id)
            sessions[id] = made
            return made
        }
    }

    /// The App Group's plist carries only what is not secret, keyed per
    /// server URL, so URL building stays synchronous; tokens stay in the
    /// keychain. Returned without a trailing slash.
    nonisolated static func server(for accountId: String) throws -> String {
        let d = UserDefaults(suiteName: appGroup)
        guard let s = d?.string(forKey: "server:\(accountId)"), !s.isEmpty else {
            log.error("no server for account \(accountId, privacy: .public); keys present: \(d?.dictionaryRepresentation().keys.sorted().joined(separator: ",") ?? "<no suite>", privacy: .public)")
            throw SessionError.signedOut
        }
        var server = s
        while server.hasSuffix("/") { server.removeLast() }
        return server
    }

    private var credentials: Credentials {
        get throws {
            guard defaults != nil else { throw SessionError.signedOut }

            var refreshToken = ""
            var expiresAt: Double = 0
            var clientId = defaults?.string(forKey: "clientId") ?? "ios"
            if let raw = SharedKeychain.oidcBlob(forServer: accountId)?.data(using: .utf8),
               let json = try? JSONSerialization.jsonObject(with: raw) as? [String: Any] {
                refreshToken = json["refreshToken"] as? String ?? ""
                expiresAt = (json["expiresAt"] as? NSNumber)?.doubleValue ?? 0
                clientId = json["clientId"] as? String ?? clientId
            }

            return Credentials(
                server: try Session.server(for: accountId),
                accessToken: SharedKeychain.accessToken(forServer: accountId) ?? "",
                refreshToken: refreshToken,
                expiresAt: expiresAt,
                clientId: clientId
            )
        }
    }

    /// A token good for at least another two minutes, refreshing if needed.
    func token(forceRefresh: Bool = false) async throws -> String {
        let c = try credentials
        let fresh = c.expiresAt > Date().timeIntervalSince1970 * 1000 + 120_000
        if !forceRefresh && fresh && !c.accessToken.isEmpty { return c.accessToken }
        return try await refresh(c)
    }

    private func refresh(_ c: Credentials) async throws -> String {
        guard !c.refreshToken.isEmpty else {
            log.error("plaat-fp no refresh token for \(self.accountId, privacy: .public); server=\(c.server, privacy: .public) accessToken=\(c.accessToken.isEmpty ? "empty" : "present", privacy: .public)")
            throw SessionError.signedOut
        }

        // Another process may have rotated the refresh token while we were
        // getting here -- re-read before spending ours, the same double-check
        // the app's refresh makes. Spending a rotated token gets invalid_grant
        // and, worse, can revoke the session family server-side.
        let current = try credentials
        if current.accessToken != c.accessToken,
           current.expiresAt > Date().timeIntervalSince1970 * 1000 + 120_000 {
            return current.accessToken
        }

        var req = URLRequest(url: try await discoverTokenEndpoint(c.server))
        req.httpMethod = "POST"
        req.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        req.httpBody = form([
            "grant_type": "refresh_token",
            "refresh_token": current.refreshToken,
            "client_id": current.clientId,
        ])
        let (data, response) = try await URLSession.shared.data(for: req)
        guard (response as? HTTPURLResponse)?.statusCode == 200,
              let body = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let access = body["access_token"] as? String
        else { throw SessionError.signedOut }

        let ttl = (body["expires_in"] as? NSNumber)?.doubleValue ?? 300
        let expiresAt = Date().timeIntervalSince1970 * 1000 + ttl * 1000

        // Write back in the app's own formats so its next read adopts the
        // rotation instead of spending a spent refresh token.
        SharedKeychain.setAccessToken(access, forServer: accountId)
        let blob: [String: Any] = [
            "refreshToken": (body["refresh_token"] as? String) ?? current.refreshToken,
            "expiresAt": expiresAt,
            "clientId": current.clientId,
        ]
        if let encoded = try? JSONSerialization.data(withJSONObject: blob),
           let json = String(data: encoded, encoding: .utf8) {
            SharedKeychain.setOidcBlob(json, forServer: accountId)
        }
        return access
    }

    private func discoverTokenEndpoint(_ server: String) async throws -> URL {
        if let cached = tokenEndpoint { return cached }
        guard let url = URL(string: server + "/.well-known/openid-configuration") else { throw SessionError.signedOut }
        let (data, _) = try await URLSession.shared.data(from: url)
        guard let doc = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let endpoint = (doc["token_endpoint"] as? String).flatMap(URL.init(string:))
        else { throw SessionError.signedOut }
        tokenEndpoint = endpoint
        return endpoint
    }

    private func form(_ fields: [String: String]) -> Data {
        var allowed = CharacterSet.alphanumerics
        allowed.insert(charactersIn: "-._~")
        return fields
            .map { "\($0.key)=\($0.value.addingPercentEncoding(withAllowedCharacters: allowed) ?? "")" }
            .joined(separator: "&")
            .data(using: .utf8)!
    }
}
