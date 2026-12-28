import SwiftUI
import WebKit

@main
struct SrimpVietApp: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 0.027, green: 0.075, blue: 0.059).ignoresSafeArea()
                AquariumView()
            }
            .statusBarHidden(true)
            .persistentSystemOverlays(.hidden)
        }
    }
}

struct AquariumView: UIViewRepresentable {
    final class Coordinator: NSObject, WKNavigationDelegate {
        func openGame(in view: WKWebView) {
            guard let url = Bundle.main.url(forResource: "Game", withExtension: "html") else {
                view.loadHTMLString("<body style='color:white;background:#07130f'>Thiếu Game.html trong ứng dụng.</body>", baseURL: nil)
                return
            }
            view.loadFileURL(url, allowingReadAccessTo: url)
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            openGame(in: webView)
        }
    }

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        let view = WKWebView(frame: .zero, configuration: config)
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.backgroundColor = .clear
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.bounces = false
        view.scrollView.isScrollEnabled = false
        view.scrollView.pinchGestureRecognizer?.isEnabled = false
        view.allowsBackForwardNavigationGestures = false
        view.navigationDelegate = context.coordinator
        context.coordinator.openGame(in: view)
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}
}
