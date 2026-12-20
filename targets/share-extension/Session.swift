// Ported verbatim from targets/file-provider/Session.swift. Each
// @bacons/apple-targets extension target compiles its own sources, so this
// is a per-target copy rather than a shared file — keep it byte-for-byte in
// sync with the File Provider target's copy (same App Group, same keys).

import Foundation
import Security

/// Server URL + OIDC tokens, shared with the app. The extension refreshes the
/// access token itself so uploads keep working while the app is not running.
///
/// Keep this identifier in sync with `com.apple.security.application-groups`
/// in `app.json` and `APP_GROUP` in `src/constants.ts`.

let appGroup = "group.fm.plaat.app"

/// The session's tokens, written by the app through expo-secure-store
/// (`src/state/session.ts`). Keep both in sync with `KEYCHAIN_ACCESS_GROUP`
/// in `src/constants.ts` and the `keychain-access-groups` entitlement.
let keychainAccessGroup = "A79KWU5V46.fm.plaat.shared"
let keychainService = "plaat-session"

/// expo-secure-store suffixes the service name with ":no-auth" or ":auth" and
/// searches both plus the bare name, so match that rather than depend on
/// which one it happened to write.
enum SharedKeychain {
    private static let services = [
        "\(keychainService):no-auth",
        "\(keychainService):auth",
        keychainService,
    ]

    private static func base(_ service: String, _ key: String) -> [String: Any] {
        let encodedKey = Data(key.utf8)
        return [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrGeneric as String: encodedKey,
            kSecAttrAccount as String: encodedKey,
            kSecAttrAccessGroup as String: keychainAccessGroup,
        ]
    }

    static func string(forKey key: String) -> String? {
        for service in services {
            var query = base(service, key)
            query[kSecReturnData as String] = true
            query[kSecMatchLimit as String] = kSecMatchLimitOne

            var item: CFTypeRef?
            if SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
               let data = item as? Data,
               let value = String(data: data, encoding: .utf8) {
                return value
            }
        }
        return nil
    }

    static func set(_ value: String, forKey key: String) {
        let query = base(services[0], key)
        SecItemDelete(query as CFDictionary)

        var insert = query
        insert[kSecValueData as String] = Data(value.utf8)
        insert[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
        SecItemAdd(insert as CFDictionary, nil)
    }
}

struct Credentials {
    var server: String
    var accessToken: String
    var refreshToken: String
    /// Epoch ms, matching `Session.expiresAt` in JS.
    var expiresAt: Double
    var clientId: String
}

enum SessionError: Error { case signedOut }

actor Session {
    static let shared = Session()

    private let defaults = UserDefaults(suiteName: appGroup)
    private var tokenEndpoint: URL?

    /// Which account's credentials to read. The app mirrors it alongside the
    /// server URL; the secrets themselves are keyed by it in the keychain, the
    /// way OCBookmark keys its authenticationData by the bookmark UUID.
    nonisolated static func accountId() throws -> String {
        guard let id = UserDefaults(suiteName: appGroup)?.string(forKey: "accountId"),
              !id.isEmpty
        else { throw SessionError.signedOut }
        return id
    }

    /// The App Group's plist carries only what is not secret, so URL building
    /// stays synchronous and the tokens stay in the keychain.
    nonisolated static func server() throws -> String {
        guard let s = UserDefaults(suiteName: appGroup)?.string(forKey: "server"), !s.isEmpty else {
            throw SessionError.signedOut
        }
        return s
    }

    /// `accessToken` is stored as the JSON blob `src/state/session.ts` writes.
    private var credentials: Credentials {
        get throws {
            guard let d = defaults else { throw SessionError.signedOut }
            let id = try Session.accountId()

            var accessToken = ""
            var expiresAt: Double = 0
            if let raw = SharedKeychain.string(forKey: "accessToken.\(id)")?.data(using: .utf8),
               let json = try? JSONSerialization.jsonObject(with: raw) as? [String: Any] {
                accessToken = json["accessToken"] as? String ?? ""
                expiresAt = json["expiresAt"] as? Double ?? 0
            }

            return Credentials(
                server: try Session.server(),
                accessToken: accessToken,
                refreshToken: SharedKeychain.string(forKey: "refreshToken.\(id)") ?? "",
                expiresAt: expiresAt,
                clientId: d.string(forKey: "clientId") ?? "plaat-fm-ios"
            )
        }
    }

    /// A token good for at least another two minutes, refreshing if needed.
    /// The margin matches OA2RefreshSafetyMarginInSeconds in OpenCloud's iOS
    /// SDK, and `src/api/client.ts`.
    func token(forceRefresh: Bool = false) async throws -> String {
        let c = try credentials
        let fresh = c.expiresAt > Date().timeIntervalSince1970 * 1000 + 120_000
        if !forceRefresh && fresh && !c.accessToken.isEmpty { return c.accessToken }
        return try await refresh(c)
    }

    private func refresh(_ c: Credentials) async throws -> String {
        guard !c.refreshToken.isEmpty else { throw SessionError.signedOut }
        // Resolved before the request, so a missing account fails without
        // spending the refresh token on a result we could not store.
        let id = try Session.accountId()

        // Another process may have rotated it while we were getting here --
        // the same double-check the SDK does before spending a refresh token.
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
            "client_id": c.clientId,
        ])
        let (data, response) = try await URLSession.shared.data(for: req)
        guard (response as? HTTPURLResponse)?.statusCode == 200,
              let body = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let access = body["access_token"] as? String
        else { throw SessionError.signedOut }

        let ttl = (body["expires_in"] as? Double) ?? 300
        let expiresAt = Date().timeIntervalSince1970 * 1000 + ttl * 1000
        let blob: [String: Any] = [
            "accessToken": access,
            "expiresAt": expiresAt,
            "lifetimeMs": ttl * 1000,
        ]
        if let encoded = try? JSONSerialization.data(withJSONObject: blob),
           let json = String(data: encoded, encoding: .utf8) {
            SharedKeychain.set(json, forKey: "accessToken.\(id)")
        }
        // LibreGraph Connect rotates refresh tokens; hand the new one back to
        // the app through the same keychain.
        if let rotated = body["refresh_token"] as? String {
            SharedKeychain.set(rotated, forKey: "refreshToken.\(id)")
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
