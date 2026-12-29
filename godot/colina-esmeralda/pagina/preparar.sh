#!/bin/bash
# Exporta la escena a web y la deja comprimida en salida/pagina, lista para publicar.
set -e; cd "$(dirname "$0")/.."; O=salida/pagina; rm -rf $O; mkdir -p $O salida/web
godot --headless --path . --export-release Web > salida/exporta.log 2>&1
for f in wasm pck; do gzip -9nc salida/web/colina.$f > $O/colina-$f.bin; done
cp salida/web/colina.js salida/web/colina.audio*.js pagina/poster.jpg pagina/escena.mp4 $O/
P="{'colina.wasm':{archivo:'colina-wasm.bin',gz:$(stat -c%s $O/colina-wasm.bin),bytes:$(stat -c%s salida/web/colina.wasm)},'colina.pck':{archivo:'colina-pck.bin',gz:$(stat -c%s $O/colina-pck.bin),bytes:$(stat -c%s salida/web/colina.pck)}}"
sed "s|/\*PESOS\*/{}|$P|" pagina/index.html > $O/index.html; ls -la $O
