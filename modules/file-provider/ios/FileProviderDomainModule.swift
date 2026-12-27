import ExpoModulesCore
import FileProvider
import WatchConnectivity
import OSLog

private let diagnostics = Logger(subsystem: "fm.plaat.app", category: "companions")

// Keep only the newest snapshot, including an explicit empty one on logout.
// All mutations run on the main queue. Background delivery needs no reachability.
private final class WatchSender: NSObject, WCSessionDelegate {
  static let shared = WatchSender()
  private var latest: [String: Any]?
  private var activating = false

  func publish(_ snapshot: [String: Any]) {
    latest = snapshot
    latest?["watch.snapshotID"] = UUID().uuidString
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    session.delegate = self
    if session.activationState == .activated {
      send(session)
    } else if !activating {
      activating = true
      session.activate()
    }
  }

  private func send(_ session: WCSession) {
    guard let latest, session.activationState == .activated else { return }
    diagnostics.info("plaat-watch paired=\(session.isPaired) installed=\(session.isWatchAppInstalled)")
    guard session.isPaired, session.isWatchAppInstalled else { return }
    do {
      try session.updateApplicationContext(latest)
      diagnostics.info("plaat-watch context submitted")
    } catch {
      diagnostics.error("plaat-watch submission failed code=\((error as NSError).code)")
    }
  }

  func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
    DispatchQueue.main.async {
      self.activating = false
      diagnostics.info("plaat-watch activation=\(state.rawValue) error=\((error as NSError?)?.code ?? 0)")
      self.send(session)
    }
  }

  func session(_ session: WCSession, didReceiveApplicationContext context: [String: Any]) {
    guard let id = context["receivedID"] as? String else { return }
    DispatchQueue.main.async {
      let current = id == self.latest?["watch.snapshotID"] as? String
      let storage = context["storage"] as? Bool ?? false
      let count = context["notifications"] as? Int ?? 0
      diagnostics.info("plaat-watch acknowledged latest=\(current) storage=\(storage) notifications=\(count)")
    }
  }

  func session(_ session: WCSession, didReceiveMessage message: [String : Any], replyHandler: @escaping ([String : Any]) -> Void) {
    Task {
      do {
        let kind = message["kind"] as? String ?? ""
        let server = (message["server"] as? String) ?? ""
        diagnostics.info("plaat-watch browse kind=\(kind, privacy: .public)")
        switch kind {
        case "drives":
          let drives = try await WatchBrowse.drives(server: server)
          let items = drives.map { ["id": $0.id, "name": $0.name] }
          replyHandler(["items": items])
        case "list":
          let drive = (message["drive"] as? String) ?? ""
          let path = (message["path"] as? String) ?? "/"
          let entries = try await WatchBrowse.list(server: server, drive: drive, path: path)
          let items = entries.map { ["id": $0.path, "name": $0.name, "path": $0.path, "isFolder": $0.isFolder, "size": $0.size] as [String: Any] }
          replyHandler(["items": items])
        case "preview":
          let drive = (message["drive"] as? String) ?? ""
          let path = (message["path"] as? String) ?? "/"
          let data = try await WatchBrowse.preview(server: server, drive: drive, path: path)
          replyHandler(["data": data, "name": (message["name"] as? String) ?? ""])
        default:
          replyHandler(["error": "unknown request"])
        }
      } catch {
        diagnostics.error("plaat-watch browse failed error=\((error as NSError).code)")
        replyHandler(["error": (error as NSError).localizedDescription])
      }
    }
  }

  func sessionWatchStateDidChange(_ session: WCSession) {
    DispatchQueue.main.async { self.send(session) }
  }
  func sessionDidBecomeInactive(_ session: WCSession) {}
  func sessionDidDeactivate(_ session: WCSession) {
    DispatchQueue.main.async { session.activate() }
  }
}

/// A replicated File Provider extension only appears in the Files app once the
/// containing app registers a domain for it — that call is unavailable from the
/// extension itself, hence this module.
public class FileProviderDomainModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FileProviderDomain")

    Function("publishWatch") { (snapshot: [String: Any]) in
      DispatchQueue.main.async { WatchSender.shared.publish(snapshot) }
    }

    AsyncFunction("resume") { (identifier: String) in
      guard #available(iOS 16.0, *) else { return }
      let domain = NSFileProviderDomain(identifier: .init(rawValue: identifier), displayName: identifier)
      guard let manager = NSFileProviderManager(for: domain) else {
        diagnostics.error("plaat-fp manager unavailable")
        return
      }
      try await manager.signalErrorResolved(NSFileProviderError(.notAuthenticated))
      try await manager.signalEnumerator(for: .rootContainer)
      try await manager.signalEnumerator(for: .workingSet)
      diagnostics.info("plaat-fp resumed domain and signalled root")
    }

    AsyncFunction("add") { (identifier: String, displayName: String) in
      guard #available(iOS 16.0, *) else { return }
      let domain = NSFileProviderDomain(
        identifier: NSFileProviderDomainIdentifier(rawValue: identifier),
        displayName: displayName
      )
      try await NSFileProviderManager.add(domain)
      diagnostics.info("plaat-fp registered domain")
    }

    /// What the system actually has, so the app reconciles against reality
    /// rather than against what this process happens to remember.
    AsyncFunction("list") { () -> [[String: String]] in
      guard #available(iOS 16.0, *) else { return [] }
      return try await NSFileProviderManager.domains().map {
        ["identifier": $0.identifier.rawValue, "displayName": $0.displayName]
      }
    }

    AsyncFunction("remove") { (identifier: String) in
      guard #available(iOS 16.0, *) else { return }
      for domain in try await NSFileProviderManager.domains()
      where domain.identifier.rawValue == identifier {
        try await NSFileProviderManager.remove(domain)
      }
    }
  }
}
