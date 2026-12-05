#!/usr/bin/env bash
set +x
set -euo pipefail
cd "$(dirname "$0")"
umask 077

original_openai="${OPENAI_API_KEY-}"
original_elevenlabs="${ELEVENLABS_API_KEY-}"
original_url="${LIVEKIT_URL-}"
original_key="${LIVEKIT_API_KEY-}"
original_secret="${LIVEKIT_API_SECRET-}"
set -a
for file in ../../openai.env ../../voice.env; do
  if [[ -f "$file" ]]; then
    source "$file"
    set +x
  fi
done
set +a
[[ -z "$original_openai" ]] || export OPENAI_API_KEY="$original_openai"
[[ -z "$original_elevenlabs" ]] || export ELEVENLABS_API_KEY="$original_elevenlabs"
[[ -z "$original_url" ]] || export LIVEKIT_URL="$original_url"
[[ -z "$original_key" ]] || export LIVEKIT_API_KEY="$original_key"
[[ -z "$original_secret" ]] || export LIVEKIT_API_SECRET="$original_secret"
unset original_openai original_elevenlabs original_url original_key original_secret

if [[ -z "${OPENAI_API_KEY-}" ]]; then
  echo "OPENAI_API_KEY is required (environment or ../../openai.env)." >&2
  exit 1
fi
export UV_CACHE_DIR="$PWD/.cache/uv"
export UV_PYTHON_INSTALL_DIR="$PWD/.python"
export PIP_CACHE_DIR="$PWD/.cache/pip"
export HF_HOME="$PWD/.cache/huggingface"
export XDG_CACHE_HOME="$PWD/.cache"
export PYTHONDONTWRITEBYTECODE=1

if [[ ! -x .venv/bin/python ]]; then
  if command -v uv >/dev/null 2>&1; then
    uv venv --python 3.12 .venv
  else
    python3 -c 'import sys; assert sys.version_info >= (3, 11), "Python 3.11+ or uv is required"'
    python3 -m venv .venv
  fi
fi
if ! .venv/bin/python -c 'import livekit.agents, livekit.plugins.openai, livekit.plugins.elevenlabs, fastapi, uvicorn' >/dev/null 2>&1 ||
   ! cmp -s requirements.txt .run/installed-requirements.txt; then
  mkdir -p .run
  if command -v uv >/dev/null 2>&1; then
    uv pip install --python .venv/bin/python -r requirements.txt
  else
    .venv/bin/python -m pip install -r requirements.txt
  fi
  cp requirements.txt .run/installed-requirements.txt
fi
if [[ ! -f node_modules/livekit-client/dist/livekit-client.umd.js ]]; then
  npm install --no-audit --no-fund --cache "$PWD/.cache/npm"
fi
exec .venv/bin/python supervisor.py start
