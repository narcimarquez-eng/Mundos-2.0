#!/bin/bash
# Escenario nuevo: kit/nuevo.sh ID ESTILO "Nombre"   → lo da de alta y deja su ficha lista para cambiar
# ESTILO: pueblo · cueva · viento · noche · tormenta · costa (copia la ficha de ese escenario) o costa_corta (una ficha corta para empezar)
set -e; cd "$(dirname "$0")/.."; ID=${1:?ID}; E=${2:?estilo}; N=${3:-$ID}; D=niveles/$ID; [ -e $D ] && { echo "ya existe $D"; exit 1; }
mkdir -p $D; cp kit/fichas/$E.json $D/ficha.json
python3 - "$ID" "$N" <<'P'
import json, re, sys, zlib
i, n = sys.argv[1:]; p = 'niveles/%s/ficha.json' % i; s = open(p).read()
s = re.sub(r'"nombre": *"[^"]*"', lambda m: '"nombre": '+json.dumps(n, ensure_ascii=False), s, count=1); s = re.sub(r'"semilla": *\d+', '"semilla": %d' % (zlib.crc32(i.encode()) % 9000+100), s, count=1); json.loads(s); open(p, 'w').write(s)
P
python3 kit/registra.py $ID; echo "listo: edita $D/ficha.json y ejecuta  niveles/rehacer.sh $ID  (jugar: escenas/$ID.scn · web: pagina/preparar.sh $ID)"
