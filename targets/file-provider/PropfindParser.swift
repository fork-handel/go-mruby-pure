import Foundation

/// Minimal `<d:multistatus>` reader: namespace-agnostic, keeps the first
/// non-empty value for each prop so 404 propstat blocks fall away on their own.
final class PropfindParser: NSObject, XMLParserDelegate {
    private var entries: [API.Entry] = []
    private var current: API.Entry?
    private var text = ""
    private var inResourceType = false

    static func parse(_ data: Data) throws -> [API.Entry] {
        let delegate = PropfindParser()
        let parser = XMLParser(data: data)
        parser.shouldProcessNamespaces = true
        parser.delegate = delegate
        guard parser.parse(), !delegate.entries.isEmpty else { throw URLError(.cannotParseResponse) }
        return delegate.entries
    }

    private static let httpDate: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(identifier: "GMT")
        f.dateFormat = "EEE, dd MMM yyyy HH:mm:ss zzz"
        return f
    }()

    func parser(_ parser: XMLParser, didStartElement name: String, namespaceURI: String?,
                qualifiedName: String?, attributes: [String: String] = [:]) {
        text = ""
        switch name {
        case "response": current = API.Entry()
        case "resourcetype": inResourceType = true
        case "collection": if inResourceType { current?.isFolder = true }
        default: break
        }
    }

    func parser(_ parser: XMLParser, foundCharacters string: String) { text += string }

    func parser(_ parser: XMLParser, didEndElement name: String, namespaceURI: String?,
                qualifiedName: String?) {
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
        case "getcontentlength":
            if let n = Int64(value), current?.size == 0 { current?.size = n }
        case "getlastmodified":
            if current?.modified == nil { current?.modified = Self.httpDate.date(from: value) }
        case "getcontenttype":
            if !value.isEmpty, current?.mime == nil { current?.mime = value }
        case "getetag":
            if !value.isEmpty, current?.etag == nil { current?.etag = value }
        case "fileid":
            if !value.isEmpty, current?.fileId == nil { current?.fileId = value }
        case "permissions":
            if !value.isEmpty, current?.permissions.isEmpty == true { current?.permissions = value }
        default:
            break
        }
    }
}
