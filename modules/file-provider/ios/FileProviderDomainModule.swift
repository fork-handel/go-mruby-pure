import ExpoModulesCore
import FileProvider

/// A replicated File Provider extension only appears in the Files app once the
/// containing app registers a domain for it — that call is unavailable from the
/// extension itself, hence this module.
public class FileProviderDomainModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FileProviderDomain")

    AsyncFunction("add") { (identifier: String, displayName: String) in
      guard #available(iOS 16.0, *) else { return }
      let domain = NSFileProviderDomain(
        identifier: NSFileProviderDomainIdentifier(rawValue: identifier),
        displayName: displayName
      )
      try await NSFileProviderManager.add(domain)
      // Credentials just changed; drop whatever Files.app has cached.
      NSFileProviderManager(for: domain)?.signalEnumerator(for: .rootContainer) { _ in }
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
