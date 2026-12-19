#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
K6_VERSION="2.4.0"
ARCHIVE="k6-v${K6_VERSION}-linux-amd64.tar.gz"
DOWNLOAD_DIR="${ROOT_DIR}/.local/tmp/k6"
BIN_DIR="${ROOT_DIR}/.local/bin"
RELEASE_URL="https://github.com/grafana/k6/releases/download/v${K6_VERSION}"

for tool in curl sha256sum tar install; do
  if ! command -v "${tool}" >/dev/null 2>&1; then
    printf 'Missing required command: %s\n' "${tool}" >&2
    exit 1
  fi
done

mkdir -p "${DOWNLOAD_DIR}" "${BIN_DIR}"
curl -fsSL "${RELEASE_URL}/${ARCHIVE}" -o "${DOWNLOAD_DIR}/${ARCHIVE}"
curl -fsSL "${RELEASE_URL}/k6-v${K6_VERSION}-checksums.txt" \
  -o "${DOWNLOAD_DIR}/k6-v${K6_VERSION}-checksums.txt"
(
  cd "${DOWNLOAD_DIR}"
  grep "${ARCHIVE}" "k6-v${K6_VERSION}-checksums.txt" | sha256sum -c -
  tar -xzf "${ARCHIVE}"
  install -m 755 "k6-v${K6_VERSION}-linux-amd64/k6" "${BIN_DIR}/k6"
)
"${BIN_DIR}/k6" version
