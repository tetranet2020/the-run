import Cocoa
let S = 1024.0, im = NSImage(size: NSSize(width: S, height: S)); im.lockFocus()
func c(_ h: Int) -> NSColor { NSColor(srgbRed: CGFloat(h>>16&255)/255, green: CGFloat(h>>8&255)/255, blue: CGFloat(h&255)/255, alpha: 1) }
let box = NSBezierPath(roundedRect: NSRect(x: 100, y: 100, width: 824, height: 824), xRadius: 185, yRadius: 185); box.addClip()
NSGradient(colors: [c(0x0c4a58), c(0x17a0a0), c(0xffd9a0)])!.draw(in: NSRect(x: 100, y: 100, width: 824, height: 824), angle: -90)
c(0xff5a3c).setFill(); NSBezierPath(ovalIn: NSRect(x: 560, y: 470, width: 210, height: 210)).fill()
c(0x0c2a33).setFill(); let r = NSBezierPath(); r.move(to: NSPoint(x: 60, y: 60)); r.line(to: NSPoint(x: 470, y: 520)); r.line(to: NSPoint(x: 540, y: 520)); r.line(to: NSPoint(x: 960, y: 60)); r.close(); r.fill()
c(0xf3efe4).setFill()
for (a, b, w0, w1) in [(100.0, 210.0, 34.0, 26.0), (270.0, 350.0, 22.0, 15.0), (395.0, 445.0, 12.0, 8.0)] { let p = NSBezierPath(); p.move(to: NSPoint(x: 510-w0, y: a)); p.line(to: NSPoint(x: 510+w0, y: a)); p.line(to: NSPoint(x: 508+w1, y: b)); p.line(to: NSPoint(x: 508-w1, y: b)); p.close(); p.fill() }
for i in 0..<3 { let y = 800.0 - Double(i)*85, p = NSBezierPath(); p.move(to: NSPoint(x: 190+Double(i)*40, y: y)); p.curve(to: NSPoint(x: 640+Double(i)*70, y: y), controlPoint1: NSPoint(x: 340, y: y+80), controlPoint2: NSPoint(x: 500, y: y-80)); p.lineWidth = 26; p.lineCapStyle = .round; c(0xf3efe4).setStroke(); p.stroke() }
im.unlockFocus()
try! NSBitmapImageRep(data: im.tiffRepresentation!)!.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
