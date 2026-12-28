import Foundation
import UIKit
import OSLog
import Security
import LocalAuthentication

private let watchBrowseLog = Logger(subsystem: "fm.plaat.app", category: "watch-browse")
private let watchAppGroup = "group.fm.plaat.app"
private let watchKeychainGroup = "A79KWU5V46.fm.plaat.shared"
private let watchOidcPrefix = "oidc-credentials::"

struct WatchDrive: Codable {
  let id: String
  let name: String
}

struct WatchEntry: Codable {
  let name: String
  let path: String
  let isFolder: Bool
  let size: Int64
  let mime: String
  let modified: String
  let owner: String
  let dimensions: String
  let hasPreview: Bool
}

enum WatchBrowse {
  static func pack<T: Encodable>(_ values: [T]) throws -> Data {
    let json = try JSONEncoder().encode(values)
    return try (json as NSData).compressed(using: .lzfse) as Data
  }

  static func drives(server: String) async throws -> [WatchDrive] {
    let data = try await request(server: server, method: "GET", path: "/graph/v1.0/me/drives")
    let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
    let values = json?["value"] as? [[String: Any]] ?? []
    let allowed = Set(["personal", "project"])
    return values.compactMap { item in
      guard let id = item["id"] as? String else { return nil }
      let type = (item["driveType"] as? String) ?? ""
      guard allowed.contains(type) else { return nil }
      return WatchDrive(id: id, name: (item["name"] as? String) ?? id)
    }
  }

  static func list(server: String, drive: String, path: String) async throws -> [WatchEntry] {
    let normalized = normalize(path)
    let davPath = "/dav/spaces/" + drive + encodePath(normalized)
    let body = Data("""
    <?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop>\
    <oc:size/><oc:owner-display-name/><oc:image/><oc:has-preview/><d:getlastmodified/><d:getcontentlength/><d:getcontenttype/><d:resourcetype/>\
    </d:prop></d:propfind>
    """.utf8)
    let data = try await request(server: server, method: "PROPFIND", path: davPath, headers: ["Depth": "1", "Content-Type": "application/xml"], body: body)
    let entries = try WatchPropfind.parse(data)
    return entries.dropFirst().compactMap { entry in
      let href = entry.href.removingPercentEncoding ?? entry.href
      guard let name = href.split(separator: "/").last.map(String.init), !name.isEmpty else { return nil }
      let child = normalized == "/" ? "/" + name : normalized + "/" + name
      return WatchEntry(name: name, path: child, isFolder: entry.isFolder, size: entry.size,
                        mime: entry.mime, modified: entry.modified, owner: entry.owner,
                        dimensions: entry.dimensions, hasPreview: entry.hasPreview)
    }
  }

  // Only send a bounded thumbnail. The source file may be huge or not an image.
  static func thumbnail(server: String, drive: String, path: String) async throws -> Data? {
    let query = "?scalingup=0&preview=1&a=1&x=320&y=320&processor=thumbnail"
    let davPath = "/dav/spaces/" + drive + encodePath(normalize(path)) + query
    let data = try await request(server: server, method: "GET", path: davPath)
    guard let image = UIImage(data: data) else { return nil }
    if data.count <= 48_000 { return data }
    for quality in [0.8, 0.55, 0.3] {
      if let compressed = image.jpegData(compressionQuality: quality), compressed.count <= 48_000 {
        return compressed
      }
    }
    return nil
  }

  private static func normalize(_ path: String) -> String {
    let trimmed = path.hasSuffix("/") && path != "/" ? String(path.dropLast()) : path
    return trimmed.hasPrefix("/") ? trimmed : "/" + trimmed
  }

  private static func encodePath(_ path: String) -> String {
    path.split(separator: "/", omittingEmptySubsequences: false).map { segment in
      segment.addingPercentEncoding(withAllowedCharacters: CharacterSet.urlPathAllowed.subtracting(CharacterSet(charactersIn: "%"))) ?? String(segment)
    }.joined(separator: "/")
  }

  private static func request(server: String, method: String, path: String, headers: [String: String] = [:], body: Data? = nil) async throws -> Data {
    let serverURL = server.hasSuffix("/") ? String(server.dropLast()) : server
    for forceRefresh in [false, true] {
      guard var comps = URLComponents(string: serverURL) else { throw URLError(.badURL) }
      let parts = path.split(separator: "?", maxSplits: 1, omittingEmptySubsequences: false)
      let pathPart = String(parts[0])
      comps.percentEncodedPath = (comps.percentEncodedPath.hasSuffix("/") ? String(comps.percentEncodedPath.dropLast()) : comps.percentEncodedPath) + pathPart
      if parts.count > 1 { comps.percentEncodedQuery = String(parts[1]) }
      guard let url = comps.url else { throw URLError(.badURL) }
      var req = URLRequest(url: url)
      req.httpMethod = method
      req.httpBody = body
      for (k, v) in headers { req.setValue(v, forHTTPHeaderField: k) }
      let token = try await token(for: serverURL, forceRefresh: forceRefresh)
      req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
      let (data, response) = try await URLSession.shared.data(for: req)
      let status = (response as? HTTPURLResponse)?.statusCode ?? 0
      if status == 401 && !forceRefresh { continue }
      guard (200..<300).contains(status) else { throw URLError(.badServerResponse) }
      return data
    }
    throw URLError(.userAuthenticationRequired)
  }

  private static func token(for server: String, forceRefresh: Bool) async throws -> String {
    let creds = readCredentials(server: server)
    let fresh = creds.expiresAt > Date().timeIntervalSince1970 * 1000 + 120_000
    if !forceRefresh && (fresh || creds.refreshToken.isEmpty) && !creds.accessToken.isEmpty { return creds.accessToken }
    guard !creds.refreshToken.isEmpty else {
      if !creds.accessToken.isEmpty { return creds.accessToken }
      throw URLError(.userAuthenticationRequired)
    }
    return try await refresh(server: server, creds: creds)
  }

  private struct Creds {
    var accessToken: String = ""
    var refreshToken: String = ""
    var expiresAt: Double = 0
    var clientId: String = "ios"
  }

  private static func readCredentials(server: String) -> Creds {
    var c = Creds()
    c.accessToken = keychainString([
      kSecClass as String: kSecClassInternetPassword,
      kSecAttrServer as String: server,
      kSecAttrAccessGroup as String: watchKeychainGroup,
      kSecAttrSynchronizable as String: false,
    ]) ?? ""
    if let raw = keychainString([
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: watchOidcPrefix + server,
      kSecAttrAccount as String: server,
      kSecAttrAccessGroup as String: watchKeychainGroup,
      kSecAttrSynchronizable as String: false,
    ])?.data(using: .utf8), let json = try? JSONSerialization.jsonObject(with: raw) as? [String: Any] {
      c.refreshToken = json["refreshToken"] as? String ?? ""
      c.expiresAt = (json["expiresAt"] as? NSNumber)?.doubleValue ?? 0
      c.clientId = json["clientId"] as? String ?? c.clientId
    }
    return c
  }

  private static func keychainString(_ query: [String: Any]) -> String? {
    var q = query
    q[kSecReturnData as String] = true
    q[kSecMatchLimit as String] = kSecMatchLimitOne
    let context = LAContext()
    context.interactionNotAllowed = true
    q[kSecUseAuthenticationContext as String] = context
    var item: CFTypeRef?
    var status = SecItemCopyMatching(q as CFDictionary, &item)
    if status == errSecItemNotFound {
      var loose = q
      loose.removeValue(forKey: kSecAttrSynchronizable as String)
      status = SecItemCopyMatching(loose as CFDictionary, &item)
    }
    guard status == errSecSuccess, let data = item as? Data, let value = String(data: data, encoding: .utf8) else { return nil }
    return value
  }

  private static func setKeychainGeneric(server: String, value: String) {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: watchOidcPrefix + server,
      kSecAttrAccount as String: server,
      kSecAttrAccessGroup as String: watchKeychainGroup,
      kSecAttrSynchronizable as String: false,
    ]
    let attributes: [String: Any] = [kSecValueData as String: Data(value.utf8)]
    if SecItemUpdate(query as CFDictionary, attributes as CFDictionary) == errSecSuccess { return }
    var add = query
    add[kSecValueData as String] = Data(value.utf8)
    add[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
    SecItemAdd(add as CFDictionary, nil)
  }

  private static func setKeychainInternetPassword(server: String, token: String) {
    let query: [String: Any] = [
      kSecClass as String: kSecClassInternetPassword,
      kSecAttrServer as String: server,
      kSecAttrAccessGroup as String: watchKeychainGroup,
      kSecAttrSynchronizable as String: false,
    ]
    let attributes: [String: Any] = [kSecValueData as String: Data(token.utf8), kSecAttrAccount as String: token]
    if SecItemUpdate(query as CFDictionary, attributes as CFDictionary) == errSecSuccess { return }
    var add = query
    add[kSecAttrAccount as String] = token
    add[kSecValueData as String] = Data(token.utf8)
    add[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
    SecItemAdd(add as CFDictionary, nil)
  }

  private static func refresh(server: String, creds: Creds) async throws -> String {
    guard let configURL = URL(string: server + "/.well-known/openid-configuration") else { throw URLError(.badURL) }
    let (configData, _) = try await URLSession.shared.data(from: configURL)
    guard let config = try? JSONSerialization.jsonObject(with: configData) as? [String: Any],
          let endpoint = (config["token_endpoint"] as? String).flatMap(URL.init(string:)) else { throw URLError(.cannotParseResponse) }
    var req = URLRequest(url: endpoint)
    req.httpMethod = "POST"
    req.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
    var allowed = CharacterSet.alphanumerics
    allowed.insert(charactersIn: "-._~")
    let body = [
      "grant_type": "refresh_token",
      "refresh_token": creds.refreshToken,
      "client_id": creds.clientId,
    ].map { "\($0.key)=\($0.value.addingPercentEncoding(withAllowedCharacters: allowed) ?? "")" }.joined(separator: "&")
    req.httpBody = Data(body.utf8)
    let (data, response) = try await URLSession.shared.data(for: req)
    let status = (response as? HTTPURLResponse)?.statusCode ?? 0
    guard status == 200,
          let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
          let access = json["access_token"] as? String else { throw URLError(.userAuthenticationRequired) }
    let ttl = (json["expires_in"] as? NSNumber)?.doubleValue ?? 300
    let expiresAt = Date().timeIntervalSince1970 * 1000 + ttl * 1000
    setKeychainInternetPassword(server: server, token: access)
    let blob: [String: Any] = [
      "refreshToken": (json["refresh_token"] as? String) ?? creds.refreshToken,
      "expiresAt": expiresAt,
      "clientId": creds.clientId,
    ]
    if let encoded = try? JSONSerialization.data(withJSONObject: blob), let jsonStr = String(data: encoded, encoding: .utf8) {
      setKeychainGeneric(server: server, value: jsonStr)
    }
    return access
  }
}

private struct WatchPropEntry {
  var modified = ""
  var owner = ""
  var width = 0
  var height = 0
  var hasPreview = true
  var dimensions: String { width > 0 && height > 0 ? "\(width) × \(height)" : "" }
  var mime = ""
  var href = ""
  var isFolder = false
  var size: Int64 = 0
}

private final class WatchPropfind: NSObject, XMLParserDelegate {
  private var entries: [WatchPropEntry] = []
  private var current: WatchPropEntry?
  private var text = ""
  private var inResourceType = false

  static func parse(_ data: Data) throws -> [WatchPropEntry] {
    let delegate = WatchPropfind()
    let parser = XMLParser(data: data)
    parser.shouldProcessNamespaces = true
    parser.delegate = delegate
    guard parser.parse(), !delegate.entries.isEmpty else { throw URLError(.cannotParseResponse) }
    return delegate.entries
  }

  func parser(_ parser: XMLParser, didStartElement name: String, namespaceURI: String?, qualifiedName: String?, attributes: [String: String] = [:]) {
    text = ""
    switch name {
    case "response": current = WatchPropEntry()
    case "resourcetype": inResourceType = true
    case "collection": if inResourceType { current?.isFolder = true }
    default: break
    }
  }

  func parser(_ parser: XMLParser, foundCharacters string: String) { text += string }

  func parser(_ parser: XMLParser, didEndElement name: String, namespaceURI: String?, qualifiedName: String?) {
    let value = text.trimmingCharacters(in: .whitespacesAndNewlines)
    text = ""
    switch name {
    case "response":
      if let entry = current { entries.append(entry) }
      current = nil
    case "resourcetype":
      inResourceType = false
    case "href":
      if current?.href.isEmpty == true { current?.href = value }
    case "owner-display-name": current?.owner = value
    case "getlastmodified": current?.modified = value
    case "width": current?.width = Int(value) ?? 0
    case "height": current?.height = Int(value) ?? 0
    case "has-preview": current?.hasPreview = !["0", "false"].contains(value.lowercased())
    case "getcontenttype": current?.mime = String(value.prefix { $0 != ";" })
    case "getcontentlength", "size":
      if let n = Int64(value), current?.size == 0 { current?.size = n }
    default:
      break
    }
  }
}
