#!/bin/zsh
# Builds the game and the Mac app: npm run build:mac -> dist/The Run.app (needs the Xcode command line tools)
set -e; cd "$(dirname "$0")/../.."; node build.mjs; M=tools/mac
F="dist/The Run.app"; T=$(mktemp -d); A="$T/The Run.app"; mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources" "$T/i.iconset"
swiftc -O -target arm64-apple-macosx13.0 $M/app.swift -o "$T/arm" & P1=$!
swiftc -O -target x86_64-apple-macosx13.0 $M/app.swift -o "$T/x86" 2>/dev/null & P2=$!
swiftc $M/icon.swift -o "$T/ic" & P3=$!
wait $P1; wait $P3
if wait $P2; then lipo -create "$T/arm" "$T/x86" -output "$A/Contents/MacOS/TheRun"; else cp "$T/arm" "$A/Contents/MacOS/TheRun"; fi
cp dist/the-run.html "$A/Contents/Resources/game.html"
"$T/ic" "$T/a.png"
for s in 16 32 128 256 512; do sips -z $s $s "$T/a.png" --out "$T/i.iconset/icon_${s}x${s}.png" >/dev/null; d=$((s*2)); sips -z $d $d "$T/a.png" --out "$T/i.iconset/icon_${s}x${s}@2x.png" >/dev/null; done
iconutil -c icns "$T/i.iconset" -o "$A/Contents/Resources/icon.icns"
cat > "$A/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleName</key><string>The Run</string><key>CFBundleIdentifier</key><string>io.github.the-run</string><key>CFBundleExecutable</key><string>TheRun</string><key>CFBundleIconFile</key><string>icon</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>5.0.0</string><key>LSMinimumSystemVersion</key><string>13.0</string><key>NSHighResolutionCapable</key><true/><key>LSApplicationCategoryType</key><string>public.app-category.racing-games</string></dict></plist>
P
xattr -cr "$A"; codesign --force --deep -s - "$A"; codesign -v "$A" && echo "signature OK"; ditto "$A" "$F"; cp "$T/a.png" "${1:-/dev/null}"; rm -rf "$T"
