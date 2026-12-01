#!/bin/sh
# Concatenate src/*.js into one IIFE (js/app.js) and bump the cache version everywhere.
set -eu
cd "$(dirname "$0")"
V=$(date +%s)
{
  printf '/* Our Week (built %s). Edit src/*.js, then run sh build.sh */\n(() => {\n' "$V"
  cat src/core.js src/rivalry.js src/legacy.js src/week.js src/features.js src/money.js src/hermoney.js src/plants.js src/feedback.js src/simple.js src/coach.js
  printf '\n})();\n'
} > js/app.js
node --check js/app.js
sed -i "s/?v=[0-9a-z]*/?v=$V/g" index.html sw.js
sed -i "s/const CACHE = 'ourweek-[^']*'/const CACHE = 'ourweek-$V'/" sw.js
echo "built v$V"
