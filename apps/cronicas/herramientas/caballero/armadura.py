import bpy
import math

# COORD_MODE: Z_UP
# ==============================================================================
# ARMADURA DEL CABALLERO RÚNICO (Crónicas del Umbral Roto)
# Armadura de placas ajustada al cuerpo MakeHuman (MPFB2) de 1,95 m en pose A: yelmo con visera y
# cresta, gola, peto con quilla, escarcelas, hombreras de tres lamas, brazales con codales,
# guanteletes, quijotes, rodilleras, grebas y escarpes; espada larga ("Espada") y escudo de
# cometa ("Escudo"), que el auto-rig deja rígidos con la mano más cercana.
# Las medidas se escriben en ejes de Three.js (X = ancho, el lado derecho del personaje en -X;
# Y = altura; Z = frente) y P() las pasa a Blender (X, -Z, Y).
# ==============================================================================
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)


def P(x, y, z):
    return (x, -z, y)


def material(nombre, color, rugosidad=0.5, metalico=0.0, emision=None):
    mat = bpy.data.materials.new(name=nombre)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = rugosidad
        bsdf.inputs["Metallic"].default_value = metalico
        if emision:
            bsdf.inputs["Emission Color"].default_value = emision
            bsdf.inputs["Emission Strength"].default_value = 2.5
    return mat


ACERO = material("Acero", (0.60, 0.61, 0.64, 1.0), 0.30, 0.92)
ACERO_OSC = material("AceroOscuro", (0.20, 0.21, 0.24, 1.0), 0.42, 0.88)
ORO = material("Oro", (0.86, 0.62, 0.26, 1.0), 0.28, 1.0)
CUERO = material("Cuero", (0.26, 0.16, 0.09, 1.0), 0.78, 0.0)
TELA = material("TelaBurdeos", (0.30, 0.06, 0.07, 1.0), 0.88, 0.0)
NEGRO = material("Visera", (0.015, 0.015, 0.02, 1.0), 0.6, 0.2)
RUNA = material("Runa", (0.55, 0.85, 1.0, 1.0), 0.3, 0.1, (0.35, 0.85, 1.0, 1.0))


def asignar(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)
    return obj


def malla(nombre, verts, caras, mat, suave=True):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(verts, [], caras)
    me.update()
    obj = bpy.data.objects.new(nombre, me)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    if suave:
        bpy.ops.object.shade_smooth()
    return asignar(obj, mat)


# --- vectores (tuplas en ejes Three) ---
def vsum(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def vres(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def vesc(a, k):
    return (a[0] * k, a[1] * k, a[2] * k)


def vcruz(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def vnorm(a):
    L = math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
    if L < 1e-9:
        return (0.0, 1.0, 0.0)
    return (a[0] / L, a[1] / L, a[2] / L)


def base(u):
    ref = (0.0, 0.0, 1.0)
    if abs(u[2]) > 0.9:
        ref = (1.0, 0.0, 0.0)
    v1 = vnorm(vcruz(u, ref))
    v2 = vnorm(vcruz(u, v1))
    return v1, v2


def loft(nombre, anillos, mat, cerrar_ini=False, cerrar_fin=False, suave=True):
    # anillos: lista de listas de puntos (ejes Three), todos con el mismo número de puntos
    n = len(anillos[0])
    verts = []
    for an in anillos:
        for p in an:
            verts.append(P(p[0], p[1], p[2]))
    caras = []
    for r in range(len(anillos) - 1):
        for i in range(n):
            j = (i + 1) % n
            caras.append((r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i))
    if cerrar_ini:
        c = (0.0, 0.0, 0.0)
        for p in anillos[0]:
            c = vsum(c, p)
        c = vesc(c, 1.0 / n)
        verts.append(P(c[0], c[1], c[2]))
        k = len(verts) - 1
        for i in range(n):
            caras.append((k, (i + 1) % n, i))
    if cerrar_fin:
        c = (0.0, 0.0, 0.0)
        for p in anillos[-1]:
            c = vsum(c, p)
        c = vesc(c, 1.0 / n)
        verts.append(P(c[0], c[1], c[2]))
        k = len(verts) - 1
        b0 = (len(anillos) - 1) * n
        for i in range(n):
            caras.append((k, b0 + i, b0 + (i + 1) % n))
    return malla(nombre, verts, caras, mat, suave)


def anillo_horiz(y, rx, zb, zf, n=28, cx=0.0, quilla=0.0, x0=None):
    # sección horizontal elíptica a la altura y; frente en +Z. quilla: arista delantera del peto
    pts = []
    zc = (zb + zf) * 0.5
    rz = (zf - zb) * 0.5
    for i in range(n):
        t = 2.0 * math.pi * i / n
        x = cx + rx * math.sin(t)
        c = math.cos(t)
        z = zc + rz * c
        if quilla > 0 and c > 0:
            z += quilla * (c ** 6)
        pts.append((x, y, z))
    return pts


def tubo(nombre, a, b, radios, mat, n=18, achatar=1.0, cerrar=False):
    # tubo de a a b; radios: lista de (t, r)
    u = vnorm(vres(b, a))
    v1, v2 = base(u)
    anillos = []
    for (t, r) in radios:
        c = vsum(a, vesc(vres(b, a), t))
        an = []
        for i in range(n):
            ang = 2.0 * math.pi * i / n
            p = vsum(c, vsum(vesc(v1, r * math.cos(ang)), vesc(v2, r * achatar * math.sin(ang))))
            an.append(p)
        anillos.append(an)
    return loft(nombre, anillos, mat, cerrar, cerrar)


def cupula(nombre, centro, eje, r, mat, fimax=1.75, n=24, m=8, escala_lat=1.0):
    # casquete esférico abierto por abajo (hombreras, rodilleras, codales)
    u = vnorm(eje)
    v1, v2 = base(u)
    anillos = []
    for k in range(1, m + 1):
        f = fimax * k / m
        an = []
        for i in range(n):
            ang = 2.0 * math.pi * i / n
            rr = r * math.sin(f)
            p = vsum(centro, vsum(vesc(u, r * math.cos(f)), vsum(vesc(v1, rr * math.cos(ang)), vesc(v2, rr * math.sin(ang) * escala_lat))))
            an.append(p)
        anillos.append(an)
    # punta
    tope = vsum(centro, vesc(u, r))
    obj = loft(nombre, anillos, mat, False, False)
    return obj


def caja(nombre, centro, tam, mat, rot_z=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=P(centro[0], centro[1], centro[2]))
    o = bpy.context.active_object
    o.name = nombre
    o.scale = (tam[0], tam[2], tam[1])
    if rot_z:
        o.rotation_euler = (0.0, 0.0, rot_z)
    return asignar(o, mat)


def esfera(nombre, centro, r, mat, esc=(1.0, 1.0, 1.0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=r, location=P(centro[0], centro[1], centro[2]))
    o = bpy.context.active_object
    o.name = nombre
    o.scale = (esc[0], esc[2], esc[1])
    bpy.ops.object.shade_smooth()
    return asignar(o, mat)


# ==============================================================================
# TORSO
# ==============================================================================
# Peto (pecho + espaldar en una pieza), con quilla central y borde superior abierto al cuello
peto = []
for (y, rx, zb, zf, q) in [
    (1.04, 0.205, -0.118, 0.168, 0.00),
    (1.12, 0.196, -0.112, 0.186, 0.01),
    (1.22, 0.190, -0.104, 0.200, 0.02),
    (1.32, 0.200, -0.108, 0.208, 0.03),
    (1.42, 0.222, -0.118, 0.214, 0.03),
    (1.51, 0.230, -0.122, 0.200, 0.02),
    (1.585, 0.215, -0.112, 0.168, 0.01),
    (1.635, 0.150, -0.082, 0.120, 0.00),
]:
    peto.append(anillo_horiz(y, rx, zb, zf, 32, 0.0, q))
loft("Peto", peto, ACERO)
# ribete dorado del escote y de la cintura
loft("Peto_Ribete", [anillo_horiz(1.628, 0.158, -0.088, 0.128, 32), anillo_horiz(1.652, 0.140, -0.078, 0.112, 32)], ORO)
loft("Cinturon", [anillo_horiz(1.02, 0.212, -0.124, 0.176, 32), anillo_horiz(1.075, 0.205, -0.12, 0.172, 32)], CUERO)
caja("Hebilla", (0.0, 1.048, 0.182), (0.07, 0.05, 0.02), ORO)
# Runa del pecho (emblema que brilla)
caja("Runa_Pecho", (0.0, 1.40, 0.245), (0.028, 0.13, 0.012), RUNA)
caja("Runa_Pecho2", (0.0, 1.43, 0.243), (0.09, 0.022, 0.012), RUNA)

# Escarcelas: tres lamas que se abren hacia abajo, y faldón de tela burdeos debajo
for k, (y0, y1, r0, r1) in enumerate([(1.03, 0.96, 0.214, 0.232), (0.975, 0.905, 0.232, 0.248), (0.92, 0.85, 0.248, 0.262)]):
    loft("Escarcela_%d" % k, [anillo_horiz(y0, r0, -0.128 - 0.012 * k, 0.178 + 0.012 * k, 32), anillo_horiz(y1, r1, -0.140 - 0.012 * k, 0.192 + 0.012 * k, 32)], ACERO if k != 1 else ACERO_OSC)
loft("Faldon", [anillo_horiz(0.88, 0.25, -0.15, 0.20, 32), anillo_horiz(0.70, 0.27, -0.17, 0.22, 32)], TELA)

# Gola
gola = []
for (y, r) in [(1.60, 0.115), (1.66, 0.092), (1.71, 0.082)]:
    gola.append(anillo_horiz(y, r, 0.02 - r * 0.95, 0.02 + r * 1.05, 24))
loft("Gola", gola, ACERO_OSC)

# ==============================================================================
# YELMO (gran yelmo con visera en T, banda dorada y cresta)
# ==============================================================================
yelmo = []
for (y, rx, zb, zf) in [
    (1.695, 0.112, -0.080, 0.212),
    (1.76, 0.118, -0.082, 0.220),
    (1.84, 0.120, -0.080, 0.214),
    (1.91, 0.112, -0.074, 0.196),
    (1.965, 0.090, -0.058, 0.165),
    (2.00, 0.058, -0.035, 0.118),
    (2.018, 0.020, 0.010, 0.060),
]:
    yelmo.append(anillo_horiz(y, rx, zb, zf, 32, 0.0, 0.018))
loft("Yelmo", yelmo, ACERO, False, True)
loft("Yelmo_Banda", [anillo_horiz(1.895, 0.116, -0.080, 0.204, 32, 0.0, 0.018), anillo_horiz(1.925, 0.108, -0.074, 0.192, 32, 0.0, 0.018)], ORO)
# visera: ranura horizontal y nasal vertical (en T)
caja("Visera_Ranura", (0.0, 1.835, 0.226), (0.17, 0.022, 0.03), NEGRO)
caja("Visera_Nasal", (0.0, 1.79, 0.229), (0.024, 0.08, 0.03), NEGRO)
for i in range(5):
    caja("Visera_Respiro_%d" % i, (0.03 + 0.022 * i, 1.75, 0.212 - 0.012 * i), (0.008, 0.03, 0.02), NEGRO)
    caja("Visera_RespiroI_%d" % i, (-0.03 - 0.022 * i, 1.75, 0.212 - 0.012 * i), (0.008, 0.03, 0.02), NEGRO)
# cresta de crin burdeos de delante atrás
cres = []
for k in range(9):
    t = k / 8.0
    ang = math.pi * (0.15 + 0.75 * t)
    cy = 1.86 + 0.16 * math.sin(ang)
    cz = 0.06 + 0.17 * math.cos(ang)
    alto = 0.07 + 0.05 * math.sin(math.pi * t)
    cres.append([(-0.012, cy, cz), (0.012, cy, cz), (0.010, cy + alto, cz - 0.01), (-0.010, cy + alto, cz - 0.01)])
loft("Cresta", cres, TELA, True, True)

# ==============================================================================
# BRAZOS (pose A): hombro, codo y muñeca de cada lado
# ==============================================================================
for lado, s in [("D", -1.0), ("I", 1.0)]:
    hombro = (0.219 * s, 1.572, 0.021)
    codo = (0.41 * s, 1.351, 0.024)
    muneca = (0.555 * s, 1.211, 0.232)
    # Hombrera: cúpula de tres lamas mirando hacia fuera y arriba
    eje = (0.62 * s, 0.78, 0.0)
    cupula("Hombrera_%s" % lado, (0.235 * s, 1.535, 0.02), eje, 0.135, ACERO, 1.55, 28, 8)
    cupula("Hombrera_Lama1_%s" % lado, (0.262 * s, 1.49, 0.02), eje, 0.125, ACERO_OSC, 1.05, 28, 4)
    cupula("Hombrera_Ribete_%s" % lado, (0.236 * s, 1.536, 0.02), eje, 0.138, ORO, 1.60, 28, 2)
    # Brazal superior, codal y avambrazo
    tubo("Brazal_%s" % lado, vsum(hombro, vesc(vres(codo, hombro), 0.28)), vsum(codo, vesc(vres(hombro, codo), 0.06)), [(0.0, 0.078), (0.5, 0.074), (1.0, 0.068)], ACERO, 20)
    cupula("Codal_%s" % lado, vsum(codo, (0.0, 0.0, -0.01)), (0.25 * s, 0.1, -0.95), 0.072, ACERO, 1.6, 20, 6)
    tubo("Avambrazo_%s" % lado, vsum(codo, vesc(vres(muneca, codo), 0.10)), vsum(muneca, vesc(vres(codo, muneca), 0.10)), [(0.0, 0.066), (0.5, 0.06), (1.0, 0.052)], ACERO, 20)
    # Guantelete: puño acampanado y mano
    tubo("Guantelete_Puno_%s" % lado, vsum(muneca, vesc(vres(codo, muneca), 0.14)), vsum(muneca, vesc(vres(muneca, codo), 0.12)), [(0.0, 0.056), (0.6, 0.07), (1.0, 0.078)], ACERO_OSC, 20)
    mano_c = (0.598 * s, 1.15, 0.30)
    esfera("Guantelete_Mano_%s" % lado, mano_c, 0.062, ACERO_OSC, (0.75, 1.25, 1.15))

# ==============================================================================
# PIERNAS
# ==============================================================================
for lado, s in [("D", -1.0), ("I", 1.0)]:
    cadera = (0.118 * s, 0.98, 0.04)
    rodilla = (0.162 * s, 0.556, 0.026)
    tobillo = (0.21 * s, 0.11, 0.012)
    tubo("Quijote_%s" % lado, cadera, vsum(rodilla, (0.0, 0.05, 0.0)), [(0.0, 0.118), (0.5, 0.104), (1.0, 0.082)], ACERO, 22)
    cupula("Rodillera_%s" % lado, vsum(rodilla, (0.0, 0.0, 0.035)), (0.0, 0.05, 1.0), 0.072, ACERO, 1.7, 22, 6)
    cupula("Rodillera_Ala_%s" % lado, vsum(rodilla, (0.04 * s, 0.0, 0.0)), (s, 0.0, 0.25), 0.055, ORO, 1.2, 18, 3)
    tubo("Greba_%s" % lado, vsum(rodilla, (0.0, -0.04, 0.0)), vsum(tobillo, (0.0, 0.02, 0.0)), [(0.0, 0.072), (0.3, 0.074), (0.8, 0.058), (1.0, 0.056)], ACERO, 22)
    # Escarpe: sección elíptica que se estrecha hacia la punta
    esc = []
    x0 = 0.218 * s
    for (z, rx, alto) in [(-0.09, 0.060, 0.13), (-0.02, 0.064, 0.125), (0.06, 0.066, 0.10), (0.14, 0.064, 0.075), (0.21, 0.055, 0.055), (0.255, 0.035, 0.035)]:
        an = []
        for i in range(18):
            t = 2.0 * math.pi * i / 18
            yy = alto * 0.5 + alto * 0.55 * math.cos(t)
            if yy < 0.0:
                yy = 0.0
            an.append((x0 - rx * math.sin(t), yy, z))  # sentido que deja las normales hacia fuera
        esc.append(an)
    loft("Escarpe_%s" % lado, esc, ACERO_OSC, True, True)

# ==============================================================================
# ESPADA LARGA (mano derecha; hoja hacia delante y arriba) y ESCUDO DE COMETA (antebrazo izquierdo)
# ==============================================================================
agarre = (-0.600, 1.14, 0.315)
dirh = vnorm((0.0, 0.62, 0.78))
v1, v2 = base(dirh)
lat = (1.0, 0.0, 0.0)
tubo("Espada_Puno", vsum(agarre, vesc(dirh, -0.11)), vsum(agarre, vesc(dirh, 0.09)), [(0.0, 0.017), (0.5, 0.019), (1.0, 0.017)], CUERO, 12, 1.0, True)
esfera("Espada_Pomo", vsum(agarre, vesc(dirh, -0.13)), 0.03, ORO)
gu = vsum(agarre, vesc(dirh, 0.11))
tubo("Espada_Guarda", vsum(gu, vesc(lat, -0.13)), vsum(gu, vesc(lat, 0.13)), [(0.0, 0.012), (0.5, 0.02), (1.0, 0.012)], ORO, 10, 1.0, True)
# hoja: prisma en rombo que se afila hasta la punta
hoja = []
L = 0.98
for (t, ancho, grosor) in [(0.0, 0.032, 0.008), (0.75, 0.027, 0.007), (0.93, 0.015, 0.005), (1.0, 0.0015, 0.001)]:
    c = vsum(gu, vesc(dirh, 0.02 + L * t))
    an = [vsum(c, vesc(lat, ancho)), vsum(c, vesc(vnorm(vcruz(dirh, lat)), grosor)), vsum(c, vesc(lat, -ancho)), vsum(c, vesc(vnorm(vcruz(dirh, lat)), -grosor))]
    hoja.append(an)
loft("Espada_Hoja", hoja, ACERO, True, True, False)
# acanaladura rúnica
c0 = vsum(gu, vesc(dirh, 0.06))
c1 = vsum(gu, vesc(dirh, 0.62))
nrm = vnorm(vcruz(dirh, lat))
an0 = [vsum(vsum(c0, vesc(lat, 0.006)), vesc(nrm, 0.0085)), vsum(vsum(c0, vesc(lat, -0.006)), vesc(nrm, 0.0085)), vsum(vsum(c0, vesc(lat, -0.006)), vesc(nrm, -0.0085)), vsum(vsum(c0, vesc(lat, 0.006)), vesc(nrm, -0.0085))]
an1 = [vsum(vsum(c1, vesc(lat, 0.005)), vesc(nrm, 0.0078)), vsum(vsum(c1, vesc(lat, -0.005)), vesc(nrm, 0.0078)), vsum(vsum(c1, vesc(lat, -0.005)), vesc(nrm, -0.0078)), vsum(vsum(c1, vesc(lat, 0.005)), vesc(nrm, -0.0078))]
loft("Espada_Runa", [an0, an1], RUNA, True, True, False)

# Escudo: placa curvada de cometa sobre la cara exterior del antebrazo izquierdo
centro = (0.565, 1.25, 0.13)
normal = vnorm((1.0, 0.0, 0.12))
arriba = vnorm((0.0, 1.0, 0.08))
ancho_v = vnorm(vcruz(arriba, normal))
contorno = []
for k in range(25):
    t = k / 24.0
    # perfil de cometa: borde superior recto, lados que se estrechan hasta la punta inferior
    yy = 0.34 - 0.80 * t
    if t < 0.12:
        w = 0.25
    else:
        w = 0.25 * (1.0 - ((t - 0.12) / 0.88) ** 1.6)
    contorno.append((yy, w))


def escudo_capa(nombre, desfase, escala, mat, grosor):
    anillos = []
    for (yy, w) in contorno:
        an = []
        for i in range(9):
            q = -1.0 + 2.0 * i / 8.0
            xx = q * w * escala
            curva = -0.10 * (xx / 0.25) ** 2  # curvatura del escudo
            p = vsum(centro, vsum(vesc(arriba, yy * escala), vsum(vesc(ancho_v, xx), vesc(normal, curva + desfase))))
            an.append(p)
        anillos.append(an)
    # cara delantera y trasera unidas por el borde
    verts = []
    for an in anillos:
        for p in an:
            verts.append(P(p[0], p[1], p[2]))
    nfil = len(anillos)
    for an in anillos:
        for p in an:
            q = vsum(p, vesc(normal, -grosor))
            verts.append(P(q[0], q[1], q[2]))
    caras = []
    off = nfil * 9
    for r in range(nfil - 1):
        for i in range(8):
            a = r * 9 + i
            caras.append((a, a + 1, a + 10, a + 9))
            caras.append((off + a, off + a + 9, off + a + 10, off + a + 1))
    for r in range(nfil - 1):
        for i in [0, 8]:
            a = r * 9 + i
            caras.append((a, a + 9, off + a + 9, off + a))
    for i in range(8):
        caras.append((i, off + i, off + i + 1, i + 1))
    return malla(nombre, verts, caras, mat, False)


escudo_capa("Escudo_Borde", 0.0, 1.0, ORO, 0.02)
escudo_capa("Escudo_Campo", 0.006, 0.92, TELA, 0.012)
# emblema: sol rúnico y umbo
umbo = vsum(centro, vesc(normal, 0.03))
cupula("Escudo_Umbo", vsum(centro, vesc(normal, -0.01)), normal, 0.06, ORO, 1.4, 20, 5)
for k in range(8):
    a = 2.0 * math.pi * k / 8.0
    d = vsum(vesc(arriba, math.cos(a)), vesc(ancho_v, math.sin(a)))
    p0 = vsum(umbo, vesc(d, 0.07))
    p1 = vsum(umbo, vesc(d, 0.15))
    tubo("Escudo_Rayo_%d" % k, p0, p1, [(0.0, 0.012), (1.0, 0.003)], ORO, 6, 0.35, True)
