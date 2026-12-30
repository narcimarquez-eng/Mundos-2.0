"""Da de alta un escenario: su escena principal y su exportación web. python3 kit/registra.py ID"""
import re, sys
i = sys.argv[1]; p = open('project.godot').read()
if 'run/main_scene.%s=' % i not in p: p = re.sub(r'(run/main_scene="[^"]*"\n)', r'\1run/main_scene.%s="res://escenas/%s.scn"\n' % (i, i), p, count=1); p = p.replace('run/main_scene=""', 'run/main_scene="res://escenas/%s.scn"' % i); open('project.godot', 'w').write(p)
e = open('export_presets.cfg').read()
if 'name="%s"\n' % i not in e:
    b = open('kit/exporta.cfg').read(); n = len(re.findall(r'^\[preset\.\d+\]$', e, re.M)); open('export_presets.cfg', 'w').write((e.rstrip()+'\n\n' if e.strip() else '')+b.replace('@N@', str(n)).replace('@ID@', i).strip()+'\n')
