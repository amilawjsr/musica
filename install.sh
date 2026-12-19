#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BIN_DIR="${HOME}/.local/bin"
TARGET="${BIN_DIR}/musica"
PYTHON_BIN="$(command -v python3)"

if [ -z "${PYTHON_BIN}" ]; then
  echo "Error: python3 is required to install musica." >&2
  exit 1
fi

mkdir -p "${BIN_DIR}"

cat > "${TARGET}" <<EOF
#!/usr/bin/env bash
export PYTHONPATH="${SCRIPT_DIR}\${PYTHONPATH:+:\$PYTHONPATH}"
exec "${PYTHON_BIN}" -m musica_app.cli "\$@"
EOF

chmod +x "${TARGET}"

# Ensure ~/.local/bin is in PATH for zsh / bash
SHELL_RC=""
if [ -n "${ZSH_VERSION:-}" ] || [ "${SHELL:-}" = "/bin/zsh" ] || [ -f "${HOME}/.zshrc" ]; then
  SHELL_RC="${HOME}/.zshrc"
elif [ -f "${HOME}/.bashrc" ]; then
  SHELL_RC="${HOME}/.bashrc"
fi

if [ -n "${SHELL_RC}" ]; then
  if ! grep -qs '\.local/bin' "${SHELL_RC}"; then
    printf '\n# Added by MUSICA installer\nexport PATH="$HOME/.local/bin:$PATH"\n' >> "${SHELL_RC}"
    echo "Added ~/.local/bin to ${SHELL_RC}"
  fi
fi

echo ""
echo "✦ MUSICA installed successfully!"
echo "  Command: ${TARGET}"
echo "  Run 'musica' in your terminal anytime to open the web studio."
echo ""
