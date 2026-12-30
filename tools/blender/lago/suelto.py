"""Convierte una pieza del juego en un GLB que lleva sus materiales y texturas dentro, para usarla en otros proyectos.
uso: python suelto.py <pieza.glb>[+otra.glb,x,y,z[,giro]…] <carpeta de texturas> <salida.glb> [r,g,b del vidrio]
Las otras piezas se unen a la primera, movidas en metros (y hacia arriba) y giradas en grados sobre el eje que mira al frente."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
ENTRA, TEX, SALE = sys.argv[1:4]; limpiar(); TROZOS = []
for e in ENTRA.split("+"):
    e, *en = e.split(","); en = [float(c) for c in en] + [0] * 4; ya = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.abspath(e))
    t = max((x for x in bpy.data.objects if x.type == 'MESH' and x not in ya), key=lambda x: len(x.data.vertices))
    if len(TROZOS): t.matrix_world = Matrix.Translation((en[0], -en[2], en[1])) @ Matrix.Rotation(math.radians(en[3]), 4, 'Y') @ t.matrix_world
    TROZOS.append(t)
o = TROZOS[0]
if len(TROZOS) > 1:
    bpy.ops.object.select_all(action='DESELECT'); activar(o)
    for t in TROZOS: t.select_set(True)
    bpy.ops.object.join()
VIDRIO = tuple(float(c) for c in sys.argv[4].split(",")) if len(sys.argv) > 4 else (1.0, .45, .06); IMG = {}
COLOR = {"carne_caracola": ((0.88, 0.24, 0.18), 0.35, 0), "sal": ((0.80, 0.76, 0.70), 0.6, 0), "paja": ((0.45, 0.30, 0.10), 0.95, 0), "casco": ((0.36, 0.20, 0.09), 0.7, 0), "cal": ((0.80, 0.76, 0.66), 0.8, 0), "vista": ((0.05, 0.16, 0.42), 0.12, 0), "corteza_pan": ((0.342, 0.095, 0.013), 0.85, 0), "miga": ((0.787, 0.539, 0.214), 0.9, 0), "teja": ((.45, .17, .08), .85, 0), "oro_viejo": ((0.612, 0.279, 0.006), 0.85, 0), "tinte": ((0.029, 0.099, 0.531), 0.35, 0), "hoja_agua": ((0.02, 0.133, 0.011), 0.42, 0), "nervio": ((0.148, 0.268, 0.043), 0.8, 0), "vidrio_boya": ((1.0, 0.485, 0.099), 0.12, 0), "acero": ((0.401, 0.442, 0.516), 0.32, 0.85), "cuero": ((0.029, 0.009, 0.003), 0.85, 0), "oro": ((0.718, 0.349, 0.043), 0.3, 0.6), "tela_roja": ((0.237, 0.002, 0.001), 0.9, 0), "tela_azul": ((0.003, 0.029, 0.349), 0.9, 0), "mimbre": ((0.237, 0.106, 0.026), 0.9, 0), "lona": ((0.485, 0.375, 0.218), 0.95, 0), "pluma_negra": ((0.001, 0.001, 0.002), 0.45, 0), "pluma_blanca": ((0.718, 0.699, 0.646), 0.8, 0), "pluma_azul": ((0.001, 0.036, 0.237), 0.4, 0), "pluma_pollo": ((0.893, 0.456, 0.036), 0.85, 0), "pico": ((0.793, 0.148, 0.004), 0.5, 0), "papel": ((.62, .50, .32), .9, 0), "corazon": ((.55, .22, .03), .4, 0), "cristal_umbra": ((.06, .02, .16), .12, .3), "plomo": ((.05, .053, .06), .5, .8), "bronce": ((.30, .16, .05), .36, .85), "hierro": ((.02, .02, .022), .5, .7), "soga": ((.11, .06, .025), .9, 0), "corcho": ((.15, .065, .022), .9, 0), "espejo": ((.86, .90, .95), .05, 1), "nenufar": ((.016, .06, .007), .35, 0), "petalo": ((.70, .27, .42), .6, 0), "polen": ((.89, .34, .007), .8, 0), "lente": ((.9, .8, .55), .05, 0), "runa": ((.022, .013, .033), .5, 0), "luz_torre": ((.13, .13, .16), .15, 0), "mOscuro": ((.003, .003, .004), .9, 0), "sopa": ((.17, .04, .005), .2, 0), "brasa": ((.05, .005, .001), .9, 0)}
BRILLO = {"vidrio_boya": ((1, .55, .16, 1), .8), "corazon": ((1, .5, .11, 1), 1.6), "cristal_umbra": ((.13, .02, .65, 1), .35), "lente": ((1, .7, .22, 1), .4), "runa": ((.39, .095, 1, 1), 1.5), "luz_torre": ((1, .64, .21, 1), 1.2), "brasa": ((1, .095, .007, 1), 2.0)}
VASO = {"ambar": (.70, .18, .006), "verde": (.01, .15, .022), "azul": (.005, .028, .34), "violeta": (.095, .013, .27), "rojo": (.45, .005, .003)}
FOTO = {"corteza": ("corteza", (.74, .64, .50), 1.0), "pena": ("roca", (.78, .80, .80), .5), "coloso": ("roca", (.62, .59, .60), .9), "coloso_claro": ("roca", (.86, .82, .76), .9), "sillar_viejo": ("revoco", (.36, .34, .37), .9), "pena_umbral": ("roca", (.62, .50, .74), .5), "madera": ("madera", (.62, .46, .34), 1.0), "talla": ("revoco", (.56, .54, .49), .45), "sillar": ("revoco", (.50, .48, .45), .55), "revoco": ("revoco", (.80, .74, .63), .5), "carbon": ("corteza", (.36, .30, .27), 1.0), "piedra": ("piedra", (.80, .79, .80), .5), "trim": ("piedra", (.95, .93, .90), .5), "pizarra": ("pizarra", (.66, .70, .78), .38)}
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
        if n in BRILLO: b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value = BRILLO[n]
if o.data.color_attributes:
    a = o.data.color_attributes[0]; o.data.color_attributes.active_color = a
    for c in a.data: c.color = (*c.color[:3], 1)
activar(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
H = next((x for x in bpy.data.objects if x.type == 'ARMATURE'), None)   # con esqueleto: se llevan también sus animaciones
if H: H.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(SALE), export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_image_format='AUTO', export_jpeg_quality=85, export_animations=bool(H), export_animation_mode='ACTIONS')
print(os.path.basename(SALE), os.path.getsize(SALE) // 1024, "KB", [m.name for m in o.data.materials])
