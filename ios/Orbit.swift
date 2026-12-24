import SwiftUI
import WebKit
import UIKit

@main
struct OrbitApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .statusBarHidden(true)
                .preferredColorScheme(.dark)
        }
    }
}

struct GameView: UIViewRepresentable {
    @Environment(\.scenePhase) private var phase

    func makeCoordinator() -> GameHost { GameHost() }

    func makeUIView(context: Context) -> WKWebView {
        let host = context.coordinator
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.setURLSchemeHandler(GameAssets(), forURLScheme: "orbit")
        config.userContentController.add(host, name: "orbit")
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = host
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 7/255, green: 10/255, blue: 20/255, alpha: 1)
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.isScrollEnabled = false
        view.scrollView.bounces = false
        view.allowsLinkPreview = false
        host.load(view)
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {
        let host = context.coordinator
        let active = phase == .active
        guard active != host.active else { return }
        host.active = active
        host.notify(view)
    }

    static func dismantleUIView(_ view: WKWebView, coordinator: GameHost) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "orbit")
        view.navigationDelegate = nil
    }
}

final class GameHost: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
    var active = false
    private let impact = UIImpactFeedbackGenerator(style: .medium)
    private let notification = UINotificationFeedbackGenerator()
    private let file = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("Orbit.json")
    private var records: [String: String] = [:]

    func load(_ view: WKWebView) {
        if let data = try? Data(contentsOf: file),
           let saved = try? JSONDecoder().decode([String: String].self, from: data) {
            records = saved
        }
        let json = (try? JSONEncoder().encode(records)) ?? Data("{}".utf8)
        let script = "window.orbitRecords = " + String(decoding: json, as: UTF8.self) + ";"
        let controller = view.configuration.userContentController
        controller.removeAllUserScripts()
        controller.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        view.load(URLRequest(url: URL(string: "orbit://game/index.html")!))
    }

    func notify(_ view: WKWebView) {
        let event = active ? "orbitActive" : "orbitInactive"
        view.evaluateJavaScript("window.dispatchEvent(new Event('\(event)'))", completionHandler: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if !active { notify(webView) }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { load(webView) }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(navigationAction.request.url?.absoluteString == "orbit://game/index.html" ? .allow : .cancel)
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.scheme == "orbit" else { return }
        if let change = message.body as? [String: String],
           let key = change["key"], let value = change["value"],
           ["orbit.career", "orbit.scores", "orbit.options", "orbit.best", "orbit.ach", "orbit.progress", "orbit.dev", "orbit.difficulty", "orbit.buffs", "orbit.haptics"].contains(key),
           value.utf8.count <= 4096 {
            records[key] = value
            do {
                try FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
                try JSONEncoder().encode(records).write(to: file, options: .atomic)
            } catch { NSLog("Orbit could not save progress: %@", error.localizedDescription) }
            return
        }
        guard active, let event = message.body as? String else { return }
        switch event {
        case "shield": impact.impactOccurred(intensity: 0.55)
        case "planet": impact.impactOccurred(intensity: 0.85)
        case "crash": notification.notificationOccurred(.error)
        case "victory": notification.notificationOccurred(.success)
        default: break
        }
    }
}

// Only packaged game assets can be served. No HTTP server or remote site.
final class GameAssets: NSObject, WKURLSchemeHandler {
    private let types = ["html": "text/html", "js": "text/javascript", "css": "text/css",
                         "png": "image/png", "svg": "image/svg+xml", "mp3": "audio/mpeg",
                         "webmanifest": "application/manifest+json"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "game",
              let mime = types[url.pathExtension],
              let root = Bundle.main.resourceURL else {
            task.didFailWithError(URLError(.badURL)); return
        }
        let path = String(url.path.dropFirst())
        let components = path.split(separator: "/")
        guard !components.contains(".."),
              components.count == 1 || (components.count == 2 && ["music", "icons"].contains(String(components[0]))) else {
            task.didFailWithError(URLError(.badURL)); return
        }
        do {
            var data = try Data(contentsOf: root.appendingPathComponent(path), options: .mappedIfSafe)
            if path == "index.html" {
                // Use the CSS system font fallbacks in the installed app.
                let html = String(decoding: data, as: UTF8.self)
                data = Data(html.components(separatedBy: "\n").filter { !$0.contains("https://fonts.") }.joined(separator: "\n").utf8)
            }
            task.didReceive(URLResponse(url: url, mimeType: mime, expectedContentLength: data.count, textEncodingName: nil))
            task.didReceive(data)
            task.didFinish()
        } catch { task.didFailWithError(error) }
    }

    // Responses above finish synchronously, leaving no pending work to cancel.
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
