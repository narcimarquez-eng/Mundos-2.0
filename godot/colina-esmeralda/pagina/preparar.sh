#!/bin/bash
# Exporta un nivel a web y lo deja comprimido, listo para publicar: preparar.sh (la Colina, en salida/pagina) o preparar.sh n13 (en salida/pagina_n13).
set -e; cd "$(dirname "$0")/.."; N=$1; O=salida/pagina${N:+_$N}; W=salida/${N:-web}; rm -rf $O; mkdir -p $O $W
godot --headless --path . --export-release ${N:-Web} > salida/exporta${N:+_$N}.log 2>&1
for f in wasm pck; do gzip -9nc $W/colina.$f > $O/colina-$f.bin & done; wait
split -b 24M -d -a 1 $O/colina-pck.bin $O/colina-pck; L=""; for i in 0 1 2 3; do [ -f $O/colina-pck$i ] && mv $O/colina-pck$i $O/colina-pck$i.bin && L="$L'colina-pck$i.bin',"; done; Z=$(stat -c%s $O/colina-pck.bin); rm $O/colina-pck.bin   # límite de 32 MB por archivo
cp $W/colina.js $W/colina.audio*.js $O/
P="{'colina.wasm':{archivos:['colina-wasm.bin'],gz:$(stat -c%s $O/colina-wasm.bin),bytes:$(stat -c%s $W/colina.wasm)},'colina.pck':{archivos:[${L%,}],gz:$Z,bytes:$(stat -c%s $W/colina.pck)}}"
sed "s|/\*PESOS\*/{}|$P|" pagina/index.html > $O/index.html
if [ -z "$N" ]; then cp pagina/poster.jpg pagina/escena.mp4 $O/; else   # los demás niveles: portada fija y su nombre
	T=$(python3 -c "import json;print(json.load(open('niveles/$N/ficha.json'))['nombre'])"); D=$(python3 -c "import json;print(json.load(open('niveles/$N/ficha.json')).get('resumen',''))")
	cp niveles/$N/portada.jpg $O/poster.jpg; sed -i "s|<title>.*</title>|<title>$T</title>|; s|<meta name=\"claude:search\" content=\"[^\"]*\"|<meta name=\"claude:search\" content=\"$D\"|; s| src=\"escena.mp4\"||; s|Colina Esmeralda|${T#* · }|g" $O/index.html
fi; ls -la $O
