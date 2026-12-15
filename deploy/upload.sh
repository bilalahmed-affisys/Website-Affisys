#!/usr/bin/env bash
# Usage: FTP_PASS=... deploy/upload.sh <remote-folder>   e.g. new  (relative to the FTP root)
set -euo pipefail
cd "$(dirname "$0")/.."
REMOTE="${1:?remote folder required}"
HOST="${FTP_HOST:-145.223.17.137}"; USER="${FTP_USER:-u686912073.demoaffisys.com}"   # affisource.com: FTP_USER=u686912073.affisource.com, folder "."
: "${FTP_PASS:?set FTP_PASS}"
up() { curl -sS --fail --ftp-create-dirs --retry 4 --retry-all-errors --retry-delay 3 --max-time 120 -u "$USER:$FTP_PASS" -T "$1" "ftp://$HOST/$REMOTE/$2"; echo "  $2"; }
up deploy/.htaccess .htaccess
cd dist
find . -type f | sed 's|^\./||' | while read -r f; do up "$f" "$f"; done
