import Cocoa
import WebKit
// Small Mac window that shows the game, no internet connection needed.
final class App: NSObject, NSApplicationDelegate {
  var win: NSWindow!, web: WKWebView!
  func applicationDidFinishLaunching(_ n: Notification) {
    let c = WKWebViewConfiguration()
    c.mediaTypesRequiringUserActionForPlayback = []
    c.preferences.isElementFullscreenEnabled = true
    let r = NSRect(x: 0, y: 0, width: 1280, height: 780)
    web = WKWebView(frame: r, configuration: c)
    win = NSWindow(contentRect: r, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
    win.title = "The Run"; win.contentView = web; win.collectionBehavior = [.fullScreenPrimary]
    win.minSize = NSSize(width: 640, height: 420); win.center(); win.isReleasedWhenClosed = false
    let m = NSMenu(), i = NSMenuItem(), s = NSMenu()
    s.addItem(withTitle: "Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
    s.addItem(withTitle: "Quit The Run", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
    i.submenu = s; m.addItem(i); NSApp.mainMenu = m
    let u = Bundle.main.url(forResource: "game", withExtension: "html")!
    web.loadFileURL(u, allowingReadAccessTo: u.deletingLastPathComponent())
    win.makeKeyAndOrderFront(nil); win.makeFirstResponder(web); NSApp.activate(ignoringOtherApps: true)
  }
  func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { true }
}
let app = NSApplication.shared, d = App()
app.setActivationPolicy(.regular); app.delegate = d; app.run()
