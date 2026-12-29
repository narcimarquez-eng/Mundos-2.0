"""Convierte una pieza del juego en un GLB que lleva sus materiales y texturas dentro, para usarla en otros proyectos.
uso: python suelto.py <pieza.glb> <carpeta de texturas> <salida.glb> [r,g,b del vidrio]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
ENTRA, TEX, SALE = sys.argv[1:4]; limpiar(); bpy.ops.import_scene.gltf(filepath=os.path.abspath(ENTRA)); o = next(x for x in bpy.data.objects if x.type == 'MESH')
VIDRIO = tuple(float(c) for c in sys.argv[4].split(",")) if len(sys.argv) > 4 else (1.0, .45, .06); IMG = {}
COLOR = {"plomo": ((.05, .053, .06), .5, .8), "bronce": ((.30, .16, .05), .36, .85), "hierro": ((.02, .02, .022), .5, .7), "soga": ((.11, .06, .025), .9, 0), "corcho": ((.15, .065, .022), .9, 0), "espejo": ((.86, .90, .95), .05, 1), "nenufar": ((.016, .06, .007), .35, 0), "petalo": ((.70, .27, .42), .6, 0), "polen": ((.89, .34, .007), .8, 0), "lente": ((.9, .8, .55), .05, 0)}
VASO = {"ambar": (.70, .18, .006), "verde": (.01, .15, .022), "azul": (.005, .028, .34), "violeta": (.095, .013, .27), "rojo": (.45, .005, .003)}
FOTO = {"madera": ("madera", (.62, .46, .34), 1.0), "talla": ("revoco", (.56, .54, .49), .45)}
def imagen(f, datos=False, lado=512):
    if f not in IMG:
        i = bpy.data.images.load(os.path.abspath(os.path.join(TEX, f))); i.scale(lado, lado); i.pack(); IMG[f] = i
        if datos: i.colorspace_settings.name = 'Non-Color'
    return IMG[f]
def foto(m, f, escala=(1, 1), datos=False, lado=512):
    N, L = m.node_tree.nodes, m.node_tree.links; t = N.new('ShaderNodeTexImage'); t.image = imagen(f, datos, lado); u = N.new('ShaderNodeUVMap'); p = N.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = (*escala, 1); L.new(u.outputs[0], p.inputs[0]); L.new(p.outputs[0], t.inputs[0]); return t
def relieve(m, b, f, escala, fuerza):
    N, L = m.node_tree.nodes, m.node_tree.links; n = N.new('ShaderNodeNormalMap'); n.inputs[0].default_value = fuerza; L.new(foto(m, f, escala, True).outputs[0], n.inputs[1]); L.new(n.outputs[0], b.inputs['Normal'])
for m in o.data.materials:
    n = m.name.split(".")[0]; m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); b, s = N.new('ShaderNodeBsdfPrincipled'), N.new('ShaderNodeOutputMaterial'); L.new(b.outputs[0], s.inputs[0]); m.use_backface_culling = False
    if n in FOTO:
        f, c, k = FOTO[n]; q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs[0].default_value = 1; q.inputs[7].default_value = (*(x ** 2.2 * 1.6 for x in c), 1); L.new(foto(m, f + "_diff.jpg", (k, k)).outputs[0], q.inputs[6]); L.new(q.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .85; relieve(m, b, f + "_nor.jpg", (k, k), .8); m.use_backface_culling = True
    elif n == "tela":
        t = foto(m, "telas.png", lado=1024); L.new(t.outputs[0], b.inputs['Base Color']); a = N.new('ShaderNodeMath'); a.operation = 'ROUND'; L.new(t.outputs[1], a.inputs[0]); L.new(a.outputs[0], b.inputs['Alpha']); b.inputs['Roughness'].default_value = .92; relieve(m, b, "lino_nor.jpg", (25.6, 7.68), .45)
    elif n == "cristal" or n.startswith("vaso_"):
        c = VASO.get(n[5:], VIDRIO); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Alpha'].default_value = .68; b.inputs['Roughness'].default_value = .06; b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = .35
    else:
        c, r_, me = COLOR[n]; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r_; b.inputs['Metallic'].default_value = me
        if n == "lente": b.inputs['Emission Color'].default_value = (1, .7, .22, 1); b.inputs['Emission Strength'].default_value = .4
a = o.data.color_attributes[0]; o.data.color_attributes.active_color = a
for c in a.data: c.color = (*c.color[:3], 1)
activar(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(SALE), export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_image_format='AUTO', export_jpeg_quality=85, export_animations=False)
print(os.path.basename(SALE), os.path.getsize(SALE) // 1024, "KB", [m.name for m in o.data.materials])
