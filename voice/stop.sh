#!/usr/bin/env bash
set +x
set -euo pipefail
cd "$(dirname "$0")"
if [[ ! -x .venv/bin/python ]]; then
  echo "No voice services have been started."
  exit 0
fi
exec .venv/bin/python supervisor.py stop
