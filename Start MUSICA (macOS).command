#!/usr/bin/env bash
# Double-click on macOS to launch MUSICA immediately (and install the `musica` CLI)
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

# Install `musica` CLI quietly if not already installed
if ! command -v musica >/dev/null 2>&1; then
  bash "$DIR/install.sh" >/dev/null 2>&1 || true
fi

export PYTHONPATH="$DIR${PYTHONPATH:+:$PYTHONPATH}"
exec python3 -m musica_app.cli "$@"
