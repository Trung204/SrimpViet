#!/bin/sh
set -eu
cd "$(dirname "$0")"
sh wasm.sh
${ESBUILD:-./node_modules/.bin/esbuild} engine.js --bundle --target=es2020 --minify --loader:.wav=dataurl --loader:.wasm=dataurl --outfile=../web/reef.js
node check.cjs
cd ..
python3 export.py "${1:-out}"
