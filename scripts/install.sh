#!/usr/bin/env bash
# MUSICA One-Line Cloud Installer (macOS & Linux)
# Usage: curl -fsSL https://raw.githubusercontent.com/amilawjsr/musica/main/scripts/install.sh | bash
set -euo pipefail

REPO_URL="https://github.com/amilawjsr/musica.git"
INSTALL_DIR="${HOME}/.local/share/musica"
BIN_DIR="${HOME}/.local/bin"

echo ""
echo "  ✦ Installing MUSICA Studio..."

if ! command -v python3 >/dev/null 2>&1; then
  echo "  ✗ Python 3 is required. Install Python 3 and retry." >&2
  exit 1
fi

if ! command -v git >/dev/null 2>&1; then
  echo "  ✗ Git is required for the curl installer. Try Homebrew instead:" >&2
  echo "    brew install amilawjsr/musica/musica" >&2
  exit 1
fi

mkdir -p "$(dirname "${INSTALL_DIR}")" "${BIN_DIR}"

if [ -d "${INSTALL_DIR}/.git" ]; then
  echo "  → Existing installation found — updating to latest..."
  git -C "${INSTALL_DIR}" fetch origin main --tags --quiet
  git -C "${INSTALL_DIR}" checkout main --quiet
  git -C "${INSTALL_DIR}" pull --ff-only origin main --quiet
else
  rm -rf "${INSTALL_DIR}"
  git clone --depth 1 --branch main "${REPO_URL}" "${INSTALL_DIR}" --quiet
fi

bash "${INSTALL_DIR}/install.sh"
