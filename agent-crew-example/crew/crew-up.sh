#!/usr/bin/env bash
# 把這組 crew 放上艦隊。需要平台的工具（PLATFORM_DIR）與管理者權限，通常由平台管理者執行。
#   PLATFORM_DIR=<平台工具的位置> ./crew/crew-up.sh              建置、推送、部署
#   PLATFORM_DIR=<平台工具的位置> ./crew/crew-up.sh --manifest   只重新部署
#   PLATFORM_DIR=<平台工具的位置> ./crew/crew-up.sh --down       撤下
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
: "${PLATFORM_DIR:?請用 PLATFORM_DIR 指定平台工具的位置；沒有的話請找平台管理者部署}"

export CREW="${CREW:-agent-crew-example}"
export IMAGE="${IMAGE:-registry.platform.local/crew/${CREW}:0.1.0}"
export CREW_DIR="$REPO"
export DOCKERFILE="$REPO/crew/Dockerfile"
export MANIFEST="$REPO/crew/crew.yaml"

exec "$PLATFORM_DIR/tools/crew-up.sh" "$@"
