"""Techos de cueva del nivel (losa de roca con prado encima) y piezas sueltas de la plantilla: liana, repisa, cristales y estalactita."""
def losas(g):
    globals().update(g); from relieve import N, z_juego; limpia(); objs = []
    for k, c in enumerate(N['cuevas']):
        a, b, y0, y1 = c['x0'], c['x1'], c['abajo'], c['arriba']; xs = np.r_[a-.02, a, np.arange(a+.35, b-.2, .35), b, b+.02]; H = y1-y0
        # contorno de la sección, de atrás a delante por arriba y vuelta por abajo: (z desde el camino, y 0..1)
        S = [(-5.5, 1.0), (-4.2, 1.0), (-3.2, 1.0), (-2.4, 1.0), (-1.6, 1.0), (-.8, 1.0), (0, 1.0), (.8, 1.0), (1.4, .99), (1.85, .93), (2.15, .78), (2.3, .58), (2.25, .38), (2.0, .20), (1.6, .07), (1.1, .0), (.4, .0), (-.4, .0), (-1.2, .0), (-2.0, .0), (-2.8, .0), (-4.0, .0), (-5.5, .0)]
        n = len(S); V = []
        for i, x in enumerate(xs):
            fin = i in (0, len(xs)-1); q = np.array(S); X = np.full(n, x); z = q[:, 0]+float(z_juego(x)); y = y0+q[:, 1]*H; fr = ss(1.2, 2.0, q[:, 0])*(q[:, 1] < .97)
            z = z+fr*(.45*np.sin(x*.9)+.28*np.sin(x*2.3+1+q[:, 1]*3)+.16*np.sin(x*5.1+q[:, 1]*7)); ba = (q[:, 1] < .05)
            y = y+ba*(.22*np.abs(np.sin(x*1.7+q[:, 0]*1.3))+.16*np.sin(x*3.7+q[:, 0]*2.1))*ss(0, 1.0, np.abs(q[:, 0])+.55); y = y+(q[:, 1] > .97)*(np.abs(q[:, 0]) > 1.3)*.05*np.sin(x*2+q[:, 0])
            if fin: m = np.array([float(z_juego(x))-1.6, (y0+y1)/2]); z = m[0]+(z-m[0])*.02; y = m[1]+(y-m[1])*.02
            V.append(np.c_[X, y, z])
        o = malla('losa%d' % k, np.concatenate(V), rejilla(n, len(xs)), m='terreno'); print('LOSA', a, b, y0, y1, 'normal de arriba', o.data.polygons[(n-1)*4+5].normal[:]); objs.append(o)
    oclusion(objs, 1.6); exporta('cuevas', objs)
def piezas(g):
    globals().update(g); limpia(); r = np.random.default_rng(4); objs = []
    # liana: un metro que se repite, dos tallos trenzados con hojas
    t = np.linspace(0, 1, 13); V, F = [], []
    for s in (0, 1):
        for i, y in enumerate(t):
            a = y*2*np.pi+s*np.pi; cx, cz = .055*np.cos(a), .055*np.sin(a)
            for k in range(6): b = k*np.pi/3; V.append((cx+.034*np.cos(b), y, cz+.034*np.sin(b)))
        B = s*13*6; F += [(B+i*6+k, B+i*6+(k+1) % 6, B+(i+1)*6+(k+1) % 6, B+(i+1)*6+k)[::-1] for i in range(12) for k in range(6)]
    ta = malla('t', V, F, m='rabo'); V, F = [], []
    for i in range(12):
        y = (i+.5)/12; a = i*2.4; l, w = r.uniform(.15, .23), .075; c, s = np.cos(a), np.sin(a); B = len(V)
        for u, q, h in ((0, 0, 0), (.45, 1, .03), (.45, -1, .03), (1, 0, -.05), (.5, 0, .06)): V.append((c*(.06+u*l)-s*q*w, y+h, s*(.06+u*l)+c*q*w))
        F += [(B, B+4, B+1), (B, B+2, B+4), (B+4, B+3, B+1), (B+4, B+2, B+3)]
    ho = malla('h', V, F, m='hoja'); modif(ho, 'SOLIDIFY', thickness=.008); li = une(ta, ho); li.name = 'liana'; objs.append(li)
    # repisa: cuña de roca que sale de la pared, plana por arriba (y = 0)
    A = np.linspace(0, 2*np.pi, 25)[:-1]; V = [(0, 0, 0)]; F = []
    for j, (R, y) in enumerate(((.55, .0), (.95, -.01), (1.02, -.10), (.93, -.30), (.66, -.62), (.30, -.95), (.05, -1.1))):
        for i, a in enumerate(A): w = 1+(.09*np.sin(a*3+j)+.06*np.sin(a*7+j*2))*(j > 0); V.append((np.cos(a)*R*w*.88, y+(.05*np.sin(a*5+j) if j > 2 else 0), np.sin(a)*R*w*.95-.15*j/6))
    F = [(0, 1+(i+1) % 24, 1+i) for i in range(24)]+[(1+j*24+i, 1+j*24+(i+1) % 24, 25+j*24+(i+1) % 24, 25+j*24+i) for j in range(6) for i in range(24)]
    objs.append(malla('repisa', V, F, m='terreno'))
    # racimo de cristales
    V, F = [], []
    for k in range(7):
        a = k*2.4; d = 0 if k == 0 else r.uniform(.16, .34); h = 1.05 if k == 0 else r.uniform(.35, .75); w = h*.17; inc = d*.9; B = len(V); cx, cz = d*np.cos(a), d*np.sin(a)
        for y, e in ((-.1, 1), (h*.72, .9)):
            for q in range(6): b = q*np.pi/3+k; V.append((cx+np.cos(a)*inc*y+w*e*np.cos(b), y, cz+np.sin(a)*inc*y+w*e*np.sin(b)))
        V.append((cx+np.cos(a)*inc*h, h, cz+np.sin(a)*inc*h)); F += [(B+q, B+6+q, B+6+(q+1) % 6, B+(q+1) % 6) for q in range(6)]+[(B+6+q, B+12, B+6+(q+1) % 6) for q in range(6)]
    objs.append(malla('cristal', V, F, m='azul', suave=False))
    A = np.linspace(0, 2*np.pi, 9)[:-1]; V = [(np.cos(a)*R*(1+.15*np.sin(a*3+j)), y, np.sin(a)*R*(1+.15*np.sin(a*3+j))) for j, (y, R) in enumerate(((.25, .42), (0, .30), (-.35, .17), (-.7, .09), (-1.05, .015))) for a in A]
    objs.append(malla('estalactita', V, [(j*8+i, j*8+(i+1) % 8, (j+1)*8+(i+1) % 8, (j+1)*8+i) for j in range(4) for i in range(8)], m='acantilado'))
    oclusion(objs, .5); globals()['OUT'] = PROY+'/modelos/'
    activa(*objs); bpy.ops.export_scene.gltf(filepath=PROY+'/modelos/plantilla.glb', use_selection=True, export_format='GLB', export_apply=True, export_yup=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_normals=True, export_animations=False)
