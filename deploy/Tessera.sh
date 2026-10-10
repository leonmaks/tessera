#!/bin/sh
# Portable launcher: keeps every piece of Tessera state inside this folder.
# Start Tessera through this script instead of running Tessera-linux-x64/Tessera directly, otherwise
# the profile lands in the desktop configuration directory and the graph with it.
# Layout: this file, with the extracted Tessera-linux-x64 folder next to it.
set -e

# Resolved from the script's own location with shell builtins only: a minimal target shell is not
# guaranteed to have dirname on PATH.
case $0 in
  */*) script_dir=${0%/*} ;;
  *) script_dir=. ;;
esac
root=$(CDPATH= cd -- "$script_dir" && pwd)
runtime="$root/Tessera-linux-x64/Tessera"

if [ ! -x "$runtime" ]; then
  echo "Tessera is missing or not executable: $runtime" >&2
  echo "Extract the whole Tessera-linux-x64 folder next to this file, then apply the permission steps in docs/DEPLOY-SBEROS.md." >&2
  exit 1
fi

# An explicitly chosen location always wins over the portable default.
if [ -z "${TESSERA_USER_DATA:-}" ]; then
  TESSERA_USER_DATA="$root/profile"
  export TESSERA_USER_DATA
fi
if [ -z "${TESSERA_GRAPH_PATH:-}" ]; then
  TESSERA_GRAPH_PATH="$root/data/graph.sqlite"
  export TESSERA_GRAPH_PATH
fi

exec "$runtime" "$@"
