#!/usr/bin/env bash
# Builds native MUSICA.app desktop bundle and MUSICA-v2.0.0-macOS.dmg installer
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VERSION="$(python3 -c "import sys; sys.path.insert(0, '${ROOT_DIR}'); from musica_app import __version__; print(__version__)")"
DIST_DIR="${ROOT_DIR}/dist"
STAGE_DIR="${DIST_DIR}/macos_stage"
APP_DIR="${STAGE_DIR}/MUSICA.app"
DMG_PATH="${DIST_DIR}/MUSICA-v${VERSION}-macOS.dmg"

rm -rf "${STAGE_DIR}" "${DMG_PATH}"
mkdir -p "${APP_DIR}/Contents/MacOS" "${APP_DIR}/Contents/Resources"

# Copy application package inside bundle
cp -R "${ROOT_DIR}/musica_app" "${APP_DIR}/Contents/Resources/musica_app"
find "${APP_DIR}/Contents/Resources/musica_app" -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true

# Build macOS AppIcon.icns from assets/musica-icon.png if available
ICON_SRC="${ROOT_DIR}/assets/musica-icon.png"
if [ -f "${ICON_SRC}" ] && command -v iconutil >/dev/null 2>&1; then
  ICONSET="${STAGE_DIR}/AppIcon.iconset"
  mkdir -p "${ICONSET}"
  for sz in 16 32 128 256 512; do
    sips -z "${sz}" "${sz}" "${ICON_SRC}" --out "${ICONSET}/icon_${sz}x${sz}.png" >/dev/null 2>&1 || true
    sz2=$((sz * 2))
    sips -z "${sz2}" "${sz2}" "${ICON_SRC}" --out "${ICONSET}/icon_${sz}x${sz}@2x.png" >/dev/null 2>&1 || true
  done
  iconutil -c icns "${ICONSET}" -o "${APP_DIR}/Contents/Resources/AppIcon.icns" || true
  rm -rf "${ICONSET}"
fi

# Info.plist
cat > "${APP_DIR}/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key>
  <string>MUSICA</string>
  <key>CFBundleDisplayName</key>
  <string>MUSICA Studio</string>
  <key>CFBundleIdentifier</key>
  <string>com.musica.studio</string>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
  <key>CFBundleVersion</key>
  <string>${VERSION}</string>
  <key>CFBundleShortVersionString</key>
  <string>${VERSION}</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleExecutable</key>
  <string>musica-desktop</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
EOF

# Native desktop launcher executable
cat > "${APP_DIR}/Contents/MacOS/musica-desktop" <<'EOF'
#!/usr/bin/env bash
set -e
RES_DIR="$(cd "$(dirname "$0")/../Resources" && pwd)"
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
export PYTHONPATH="${RES_DIR}"

PYTHON_BIN="$(command -v python3 || true)"
if [ -z "${PYTHON_BIN}" ]; then
  osascript -e 'display dialog "Python 3 is required to run MUSICA. Please install Python 3 from python.org or Homebrew." buttons {"OK"} default button 1 with icon stop'
  exit 1
fi

# Find a free port and start MUSICA local server
PORT="$("${PYTHON_BIN}" -c "import musica_app.server as s; print(s.find_available_port(8765))")"
URL="http://127.0.0.1:${PORT}"

"${PYTHON_BIN}" -m musica_app.cli --port "${PORT}" --no-open >/tmp/musica-desktop.log 2>&1 &
SERVER_PID=$!

cleanup() {
  kill "${SERVER_PID}" >/dev/null 2>&1 || true
}
trap cleanup EXIT

sleep 0.6

# Open in standalone desktop app window if Chromium-based browser is installed, else default browser
if [ -d "/Applications/Google Chrome.app" ]; then
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --app="${URL}" --window-size=1440,900 >/dev/null 2>&1 || open "${URL}"
elif [ -d "/Applications/Brave Browser.app" ]; then
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" --app="${URL}" --window-size=1440,900 >/dev/null 2>&1 || open "${URL}"
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" --app="${URL}" --window-size=1440,900 >/dev/null 2>&1 || open "${URL}"
else
  open "${URL}"
  wait "${SERVER_PID}"
fi
EOF
chmod +x "${APP_DIR}/Contents/MacOS/musica-desktop"

# Add Applications symlink for drag-and-drop DMG install
ln -s /Applications "${STAGE_DIR}/Applications"

# Build compressed DMG
hdiutil create -volname "MUSICA v${VERSION}" -srcfolder "${STAGE_DIR}" -ov -format UDZO "${DMG_PATH}" >/dev/null
rm -rf "${STAGE_DIR}"

echo "✓ Built macOS installer: ${DMG_PATH}"
