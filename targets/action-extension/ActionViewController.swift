// Action Extension entry point - "Open in OpenCloud" on a file already in
// Files.app or another app. Same drive-picker + upload flow as
// targets/share-extension/ShareViewController.swift (it's the same job, just
// reached from com.apple.ui-services instead of com.apple.share-services);
// structure follows opencloud-ios's "OpenCloud Action Extension".

import UIKit

/// Wraps `ActionViewController` in a nav bar for a title + Cancel button.
class ActionNavigationController: UINavigationController {
    override func viewDidLoad() {
        super.viewDidLoad()
        setViewControllers([ActionViewController()], animated: false)
    }
}

/// Lists the user's drives; tapping one uploads the acted-on file to that
/// drive's root.
///
/// ponytail: no folder picker, same as the Share Extension - see the
/// ponytail note on ShareViewController for the upgrade path.
class ActionViewController: UITableViewController {
    private var drives: [API.Drive] = []

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Open in OpenCloud"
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
