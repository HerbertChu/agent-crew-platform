#!/usr/bin/env bash
# 這組 crew 的名稱、image 與部署檔。一般不直接執行，用 crew-agent 指令（在 crew 的根目錄）：
#   crew-agent deploy --crew-dir .              建置、推送、部署
#   crew-agent deploy --crew-dir . --manifest   只重新部署
#   crew-agent down --crew-dir .                撤下
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PLATFORM_DIR="${PLATFORM_DIR:-$HOME/.agent-fleet/tools/deploy/agent-crew-platform}"
if [[ ! -x "$PLATFORM_DIR/tools/crew-up.sh" ]]; then
  echo "找不到平台的部署工具（${PLATFORM_DIR}）。請先安裝或更新開發工具，見 repo 的 README。" >&2
  exit 1
fi

export CREW="${CREW:-agent-crew-example}"
export IMAGE="${IMAGE:-registry.platform.local/crew/${CREW}:0.1.0}"
export CREW_DIR="$REPO"
export DOCKERFILE="$REPO/crew/Dockerfile"
export MANIFEST="$REPO/crew/crew.yaml"

exec "$PLATFORM_DIR/tools/crew-up.sh" "$@"
