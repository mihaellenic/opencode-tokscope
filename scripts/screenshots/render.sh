#!/bin/sh
# Render the generated docs/images/*.html mockups to PNG at 2x with headless Chrome.
# Run `bun scripts/screenshots/generate.ts` first. Set CHROME to use another browser binary.
set -eu
cd "$(dirname "$0")/../.."
chrome=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
profile=$(mktemp -d)
trap 'rm -rf "$profile"' EXIT
for name in overview sidebar; do
  page=docs/images/tokscope-$name.html
  size=$(sed -n 's/.*name="viewport-size" content="\([0-9]*x[0-9]*\)".*/\1/p' "$page" | head -n 1)
  [ -n "$size" ] || { echo "$page has no viewport-size; run scripts/screenshots/generate.ts" >&2; exit 1; }
  "$chrome" --headless=new --disable-gpu --user-data-dir="$profile" --hide-scrollbars \
    --force-device-scale-factor=2 --window-size="${size%x*},${size#*x}" --virtual-time-budget=2000 \
    --screenshot="docs/images/tokscope-$name.png" "file://$PWD/$page" >/dev/null 2>&1
  echo "rendered docs/images/tokscope-$name.png ($size at 2x)"
done
