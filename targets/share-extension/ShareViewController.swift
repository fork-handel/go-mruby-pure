// Share Extension entry point. Structure (item-provider extraction, upload
// progress, completeRequest/cancelRequest) follows opencloud-ios's
// "OpenCloud Share Extension" (ShareExtensionViewController.swift), scaled
// down to this app's needs; the upload call reuses API.swift/Session.swift
// from targets/file-provider.

import UIKit
import UniformTypeIdentifiers

/// Just wraps `ShareViewController` in a nav bar so it gets a title and a
/// Cancel button — the system presents whatever `NSExtensionPrincipalClass`
/// names directly, with no navigation chrome of its own.
class ShareNavigationController: UINavigationController {
    override func viewDidLoad() {
        super.viewDidLoad()
        setViewControllers([ShareViewController()], animated: false)
    }
}

/// Lists the user's drives; tapping one uploads every shared item to that
/// drive's root.
///
/// ponytail: no folder picker — everything lands in the drive root. Add a
/// PROPFIND-backed folder browser (see targets/file-provider/Enumerator.swift
/// for the parsing pattern) if users need to pick a subfolder.
class ShareViewController: UITableViewController {
    private var drives: [API.Drive] = []

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Save to OpenCloud"
        navigationItem.leftBarButtonItem = UIBarButtonItem(
            barButtonSystemItem: .cancel, target: self, action: #selector(cancel)
        )
        loadDrives()
    }

    private func loadDrives() {
        Task {
            do {
                let drives = try await API.drives()
                await MainActor.run {
                    self.drives = drives
                    self.tableView.reloadData()
                }
            } catch {
                await MainActor.run { self.showError(error) }
            }
        }
    }

    private func showError(_ error: Error) {
        let message = error is SessionError
            ? "Sign in to the OpenCloud app first."
            : error.localizedDescription
        let alert = UIAlertController(title: "Couldn't load OpenCloud", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { [weak self] _ in self?.cancel() })
        present(alert, animated: true)
    }

    @objc private func cancel() {
        extensionContext?.cancelRequest(withError: NSError(domain: NSCocoaErrorDomain, code: NSUserCancelledError))
    }

    // MARK: - Table

    override func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { drives.count }

    override func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let cell = UITableViewCell(style: .default, reuseIdentifier: nil)
        cell.textLabel?.text = drives[indexPath.row].name
        cell.accessoryType = .disclosureIndicator
        return cell
    }

    override func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        tableView.deselectRow(at: indexPath, animated: true)
        upload(to: drives[indexPath.row])
    }

    // MARK: - Upload

    private func upload(to drive: API.Drive) {
        let progress = UIAlertController(title: "Uploading…", message: nil, preferredStyle: .alert)
        present(progress, animated: true)

        Task {
            do {
                let files = try await SharedItems.extract(from: extensionContext)
                for file in files {
                    try await API.upload(try API.davURL(drive: drive.id, path: "/" + file.lastPathComponent), from: file)
                }
                await MainActor.run {
                    progress.dismiss(animated: true) {
                        self.extensionContext?.completeRequest(returningItems: nil)
                    }
                }
            } catch {
                await MainActor.run {
                    progress.dismiss(animated: true) { self.showError(error) }
                }
            }
        }
    }
}
