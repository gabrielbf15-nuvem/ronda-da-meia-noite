"""Esculpe, cobre de pelo e renderiza o lobisomem no Blender (Cycles).

Uso (Python 3.13):
  pip install bpy==5.3.1 numpy pillow
  python arte/blender/lobisomem.py criatura-lobisomem [altura] [amostras] [--transformado] [--rascunho] [--sem-pelo]

Grava public/arte/<nome-da-figura>.webp, recortada, de perfil, olhando para a direita e com fundo
transparente, e atualiza a medida dela em src/arte/figuras.json (o mesmo formato de arte/pintar.mjs).
Eixos: x = frente do bicho, y negativo = lado da camera, z = altura. 1 unidade = 1 metro.
"""
import json, math, os, sys, tempfile
import bpy
import numpy as np
from mathutils import Vector, kdtree, noise

args = [a for a in sys.argv[1:] if not a.startswith('--')]
NOME = args[0]
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
SAIDA = os.path.join(tempfile.mkdtemp(), 'figura.png')
ALTURA = int(args[1]) if len(args) > 1 else 1200
AMOSTRAS = int(args[2]) if len(args) > 2 else 96
TRANSFORMADO = '--transformado' in sys.argv
PELADO = '--sem-pelo' in sys.argv
DENS = 60000 if '--rascunho' in sys.argv else 170000
rng = np.random.default_rng(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene

# ---------- materiais ----------
def material(nome, cor, rug=.5, emite=0, **extra):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Roughness'].default_value = rug
    if emite:
        b.inputs['Emission Color'].default_value = (*cor, 1); b.inputs['Emission Strength'].default_value = emite
    for k, v in extra.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m

PELE = material('pele', (.014, .010, .010), .6)
OSSO = material('dente', (.72, .60, .40), .3)
GARRA = material('garra', (.16, .12, .09), .28)
BOCA = material('boca', (.030, .004, .004), .35)
FOCINHO = material('focinho', (.012, .010, .011), .22)
OLHO = material('olho', (1, .17, .006), .3, 2.6)
PUPILA = material('pupila', (.01, .004, .002), .2)
PANO = material('pano', (.13, .009, .007), .95)

# ---------- corpo: cadeias de esferas fundidas ----------
# cada ponto: x, y, z, raio, comprimento do pelo
def cadeia(*p): return [np.array(q, float) for q in p]
PERTO, LONGE = -1, 1
CORPO = {
 'tronco': cadeia((-.30,0,1.00,.185,.07),(-.14,0,1.13,.17,.05),(.04,0,1.33,.255,.065),(.17,0,1.52,.30,.15),(.27,0,1.64,.26,.20)),
 'peito': cadeia((.22,0,1.34,.20,.05),(.33,0,1.52,.21,.10)),
 'pescoco': cadeia((.27,0,1.66,.25,.21),(.44,0,1.71,.215,.20),(.58,0,1.74,.185,.14)),
 'cranio': cadeia((.60,0,1.89,.150,.09),(.70,0,1.895,.125,.045)),
 'focinho': cadeia((.73,0,1.872,.108,.022),(.86,0,1.848,.084,.016),(.965,0,1.832,.070,.012)),
 'mandibula': cadeia((.62,0,1.765,.088,.055),(.75,0,1.675,.062,.035),(.865,0,1.590,.046,.022)),
 'rabo': cadeia((-.42,0,1.05,.065,.12),(-.60,.03,.93,.052,.17),(-.78,.05,.74,.035,.17),(-.88,.05,.56,.014,.12)),
}
for l, s in (('P', PERTO), ('L', LONGE)):
    CORPO['bochecha'+l] = cadeia((.66,.085*s,1.83,.072,.09),(.735,.06*s,1.80,.05,.04))
    CORPO['testa'+l] = cadeia((.70,.098*s,1.966,.038,.03),(.780,.097*s,1.944,.032,.010),(.835,.050*s,1.912,.028,.010))
    CORPO[f'focinhoruga{l}'] = cadeia((.86,.050*s,1.885,.026,.008),(.95,.034*s,1.872,.022,.006))
    CORPO['trapezio'+l] = cadeia((.34,.08*s,1.74,.16,.2),(.22,.26*s,1.66,.165,.15))
CORPO['cinturaP'] = cadeia((-.14,-.09,1.06,.15,.08),(-.27,-.13,.96,.18,.08))
CORPO['cinturaL'] = cadeia((-.14,.09,1.06,.15,.08),(-.24,.13,.96,.18,.08))
# pernas de lobo: coxa, joelho, jarrete, planta
CORPO['pernaP'] = cadeia((-.29,-.17,.93,.195,.06),(-.18,-.22,.74,.160,.045),(-.07,-.24,.58,.100,.03),(-.20,-.25,.45,.085,.035),(-.375,-.26,.31,.052,.05),(-.335,-.27,.17,.046,.035),(-.275,-.27,.065,.058,.022))
CORPO['pernaL'] = cadeia((-.22,.17,.93,.19,.06),(.00,.20,.79,.155,.045),(.17,.22,.65,.100,.03),(.10,.22,.48,.082,.035),(.01,.22,.31,.052,.05),(.08,.22,.17,.046,.035),(.15,.22,.065,.058,.022))
# bracos compridos
CORPO['bracoP'] = cadeia((.20,-.33,1.58,.175,.10),(.13,-.43,1.40,.130,.05),(.08,-.48,1.20,.086,.05),(.24,-.52,1.08,.090,.08),(.42,-.54,.99,.050,.07),(.50,-.54,.955,.050,.02))
CORPO['bracoL'] = cadeia((.26,.33,1.60,.155,.12),(.42,.44,1.44,.115,.07),(.58,.48,1.27,.080,.06),(.76,.46,1.27,.080,.08),(.95,.43,1.32,.052,.06),(1.02,.43,1.34,.056,.02))
GARRAS, DEDOS = [], []
def mao(base, frente, lado, s):
    """Quatro dedos e polegar abertos em leque, dobrados na ponta."""
    base, frente, lado = Vector(base), Vector(frente).normalized(), Vector(lado).normalized()
    baixo = frente.cross(lado).normalized() * s
    for i, (a, c) in enumerate(((-.42,.165),(-.13,.20),(.16,.20),(.44,.175),(1.15,.12))):
        d = (frente*math.cos(a) + lado*math.sin(a)).normalized()
        j0 = base + d*.035; j1 = base + d*(c*.60) - baixo*.030; j2 = base + d*c + baixo*.030
        CORPO[f'dedo{len(DEDOS)}'] = cadeia((*j0,.036,.016),(*j1,.031,.013),(*j2,.024,.007)); DEDOS.append(1)
        GARRAS.append((j2, (d + baixo*.45).normalized(), (d*.2 + baixo).normalized(), .135, .020))
mao((.525,-.54,.94), (.86,-.12,-.46), (.38,-.42,.80), 1)
mao((1.045,.42,1.35), (.93,-.12,.30), (-.22,-.35,.90), 1)
for (x, y) in ((-.255,-.27),(.17,.22)):
    for i in range(4):
        dy = (i-1.5)*.052; a = (i-1.5)*.17
        p1 = Vector((x+.085, y+dy, .052)); p2 = Vector((x+.145, y+dy*1.35, .034))
        CORPO[f'pe{x}{i}'] = cadeia((x,y+dy*.6,.06,.045,.02),(*p1,.036,.016),(*p2,.028,.008))
        GARRAS.append((p2, Vector((1,a,.12)).normalized(), Vector((.5,a,-.9)).normalized(), .075, .016))

# a cabeca e modelada na origem dela e depois aumentada, baixada e projetada a frente
PIVO, AUM, DESCE = np.array([.58,0,1.86]), 1.2, math.radians(7)
RC = np.array([[math.cos(DESCE),0,math.sin(DESCE)],[0,1,0],[-math.sin(DESCE),0,math.cos(DESCE)]])
VAI = np.array([.05,0,-.135])
def cabeca(p): return (np.asarray(p)-PIVO)@RC.T*AUM + PIVO + VAI
def descabeca(p): return (p-VAI-PIVO)/AUM@RC + PIVO
NA_CABECA = ('cranio','focinho','mandibula','testa','bochecha')
for nome, pts in CORPO.items():
    if nome.startswith(NA_CABECA):
        for q in pts: q[:3] = cabeca(q[:3]); q[3:] *= AUM

esferas, eixo = [], []   # centro, raio, pelo ; direcao da cadeia
for nome, pts in CORPO.items():
    for a, b in zip(pts, pts[1:]):
        n = max(2, int(np.linalg.norm(b[:3]-a[:3]) / (.22*min(a[3], b[3]))))
        d = (b[:3]-a[:3])/np.linalg.norm(b[:3]-a[:3])
        for t in np.linspace(0, 1, n, endpoint=False):
            esferas.append(a*(1-t)+b*t); eixo.append(d)
    esferas.append(pts[-1]); eixo.append(d)
esferas, eixo = np.array(esferas), np.array(eixo)

def objeto(nome, v, f, mat, liso=True):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(x) for x in v], [], [tuple(x) for x in f]); me.update()
    if liso: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    o = bpy.data.objects.new(nome, me); me.materials.append(mat); cena.collection.objects.link(o); return o

bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1); base = bpy.context.object
bv = np.array([v.co[:] for v in base.data.vertices]); bf = np.array([p.vertices[:] for p in base.data.polygons]); bpy.data.objects.remove(base)
V = np.concatenate([bv*e[3]+e[:3] for e in esferas]); Fa = np.concatenate([bf+i*len(bv) for i in range(len(esferas))])
corpo = objeto('corpo', V, Fa, PELE)
def modificar(o, tipo, **k):
    m = o.modifiers.new(tipo, tipo)
    for a, b in k.items(): setattr(m, a, b)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=m.name)
modificar(corpo, 'REMESH', mode='VOXEL', voxel_size=.0085, use_smooth_shade=True)
modificar(corpo, 'SMOOTH', factor=.5, iterations=7)

# ---------- cabeca: boca, dentes, focinho, olhos, orelhas ----------
def tubo(nome, pts, mat, lados=14):
    """Tubo afinado por uma lista de (x,y,z,raio)."""
    v, f = [], []; P = [Vector(p[:3]) for p in pts]
    for i, p in enumerate(P):
        t = (P[min(i+1, len(P)-1)]-P[max(i-1, 0)]).normalized(); a = t.orthogonal().normalized()
        if i and abs(t.dot(u0)) < .99: a = (u0 - t*t.dot(u0)).normalized()
        u0 = a; b = t.cross(a)
        for k in range(lados):
            w = k/lados*math.tau; v.append(p + (a*math.cos(w)+b*math.sin(w))*pts[i][3])
    for i in range(len(P)-1):
        for k in range(lados):
            q = (k+1) % lados; f.append((i*lados+k, i*lados+q, (i+1)*lados+q, (i+1)*lados+k))
    f.append(tuple(range(lados))[::-1]); f.append(tuple((len(P)-1)*lados+k for k in range(lados)))
    return objeto(nome, v, f, mat)
def curvo(p, d, dobra, comp, r, mat, n=7):
    pts = []
    for i in range(n):
        t = i/(n-1); q = p + d*comp*t + dobra*comp*.42*t*t
        pts.append((*q, max(r*(1-t)**.75, .0006)))
    return tubo('ponta', pts, mat, 10)
def bola(p, r, mat, esc=(1,1,1)):
    o = objeto('bola', bv*np.array(esc)*r + np.array(p), bf, mat); return o

tubo('ceu', [(.68,0,1.80,.055),(.82,0,1.785,.056),(.93,0,1.775,.050),(.985,0,1.785,.02)], BOCA)
tubo('chao', [(.65,0,1.775,.06),(.765,0,1.708,.047),(.86,0,1.625,.036),(.893,0,1.612,.012)], BOCA)
tubo('lingua', [(.69,0,1.76,.030),(.78,-.004,1.742,.030),(.86,-.012,1.690,.026),(.915,-.022,1.668,.012)], material('lingua', (.12, .016, .016), .32))
for s in (PERTO, LONGE):
    for i, (x, c) in enumerate(((.775,.030),(.805,.034),(.835,.032),(.865,.030),(.89,.032),(.925,.078),(.955,.030),(.975,.026))):
        z = 1.845-(x-.74)*.22-.050; y = s*(.074-(x-.74)*.10) if x < .94 else s*(.034 if x < .965 else .012)
        curvo(Vector((x, y, z)), Vector((.06, s*.12, -1)).normalized(), Vector((-.5,0,0)), c, .0075 if c < .06 else .0125, OSSO)
    for x, c in ((.735,.026),(.763,.030),(.790,.028),(.816,.028),(.855,.064),(.882,.026)):
        z = 1.728-(x-.70)*.62+.020; y = s*(.054-(x-.70)*.12) if x < .87 else s*.010
        curvo(Vector((x, y, z)), Vector((.10, s*.16, 1)).normalized(), Vector((-.4,0,0)), c, .007 if c < .06 else .0115, OSSO)
    # olho fundo, com palpebra pesada
    bola((.788, s*.084, 1.908), .0265, OLHO, (1,.85,.66)); bola((.803, s*.1015, 1.908), .0068, PUPILA, (.8,.8,1.5))
    # orelha: folha dobrada
    ba, pa = Vector((.565, s*.095, 1.985)), Vector((.41, s*.20, 2.215)); e = (pa-ba); L = e.length; e.normalize()
    fr = Vector((.62, s*-.32, .40)); fr = (fr-e*fr.dot(e)).normalized(); la = e.cross(fr)
    v, f = [], []; N, M = 14, 11
    for i in range(N+1):
        t = i/N; w = .082*(1-t**1.7)**.8*(1+.25*math.sin(t*math.pi))
        for j in range(M):
            u = j/(M-1)*2-1; v.append(ba + e*L*t + la*w*u + fr*(.045*u*u*(1-t*.7)-.02) - Vector((.05,0,0))*t*t)
    for i in range(N):
        for j in range(M-1): k = i*M+j; f.append((k, k+1, k+M+1, k+M))
    o = objeto('orelha', v, f, PELE); modificar(o, 'SOLIDIFY', thickness=.012, offset=0); o.name = 'orelha'+('P' if s < 0 else 'L')
bola((1.022, 0, 1.862), .040, FOCINHO, (.75,1,.70))
for s in (-1, 1): bola((1.040, s*.025, 1.856), .010, PUPILA, (.9,.7,.9))
for o in bpy.data.objects:
    if o is not corpo:
        for v in o.data.vertices: v.co = cabeca(v.co[:])
        o.data.update()
for p, d, c, comp, r in GARRAS: curvo(p, d, c, comp, r, GARRA)

# ---------- pelo ----------
def ruido(p, e, o=0): return noise.noise_vector(Vector(p)*e + Vector((o, o*2, o*3)))
def pelagem(obj, dens, fator=1, orelha=False):
    me = obj.data; me.calc_loop_triangles()
    vs = np.empty(len(me.vertices)*3); me.vertices.foreach_get('co', vs); vs = vs.reshape(-1, 3)
    tr = np.empty(len(me.loop_triangles)*3, int); me.loop_triangles.foreach_get('vertices', tr); tr = tr.reshape(-1, 3)
    nv = np.empty(len(me.vertices)*3); me.vertices.foreach_get('normal', nv); nv = nv.reshape(-1, 3)
    A, B, C = vs[tr[:,0]], vs[tr[:,1]], vs[tr[:,2]]
    ar = np.linalg.norm(np.cross(B-A, C-A), axis=1)/2; n = int(ar.sum()*dens)
    q = rng.choice(len(tr), n, p=ar/ar.sum()); r1, r2 = np.sqrt(rng.random(n)), rng.random(n)
    w = np.stack([1-r1, r1*(1-r2), r1*r2], 1)[:, :, None]
    P = (vs[tr[q]]*w).sum(1); N = (nv[tr[q]]*w).sum(1); N /= np.linalg.norm(N, axis=1)[:, None]
    comp, sent = np.zeros(n), np.zeros((n, 3))
    if orelha: comp[:] = .022; sent[:] = (-.45, 0, .9)
    else:
        for i in range(0, n, 20000):
            d = np.linalg.norm(P[i:i+20000, None]-esferas[None, :, :3], axis=2)-esferas[None, :, 3]
            k = np.exp(-np.clip(d-d.min(1)[:, None], 0, None)/.022); k /= k.sum(1)[:, None]
            comp[i:i+20000] = k@esferas[:, 4]; sent[i:i+20000] = k@(eixo*np.where(EIXO_INV, -1, 1)[:, None])
    fora = np.zeros(n, bool)
    if COBERTO and not orelha:   # sem pelo debaixo do pano
        arv = kdtree.KDTree(sum(map(len, COBERTO)))
        for i, p in enumerate(np.concatenate(COBERTO)): arv.insert(p, i)
        arv.balance(); fora |= np.array([arv.find(p)[2] < .012 for p in P])
    if not orelha:
        # sem pelo dentro da boca, em volta do olho e na ponta do focinho
        Q = descabeca(P); x, y, z = Q.T; meio = 1.835-(x-.70)*.52
        fora |= (x > .73) & (abs(z-(meio-.045)) < .040+(x-.73)*.16) & (abs(y) < .055)
        for s in (-1, 1): fora |= np.linalg.norm(Q-np.array([.800, s*.090, 1.908]), axis=1) < .025
        fora |= np.linalg.norm(Q-np.array([1.02, 0, 1.85]), axis=1) < .042
    P, N, comp, sent = P[~fora], N[~fora], comp[~fora], sent[~fora]; n = len(P)
    # mechas: cada fio puxa para o centro de um tufo proximo
    tufo, vento = ((np.array([ruido(p, e, o) for p in vs])[tr[q]]*w).sum(1)[~fora] for e, o in ((17, 0), (5, 9))); fio = rng.normal(size=(n, 3))
    sent = sent + np.array([-.10, 0, -.42]); sent -= N*(sent*N).sum(1)[:, None]*.9
    sent /= np.linalg.norm(sent, axis=1)[:, None]+1e-6
    tam = comp*fator*(.62+.5*rng.random(n))*(1+.55*tufo[:, 0]); tam = np.clip(tam, .011, None)
    ergue = np.clip(.42+comp*1.9, 0, .85)[:, None]
    curto = np.clip(comp/.07, .22, 1)[:, None]; tufo, vento = tufo*curto, vento*curto
    d0 = N*ergue + sent*.75 + tufo*.7 + vento*.25 + fio*.055
    d0 /= np.linalg.norm(d0, axis=1)[:, None]
    K = 6; t = np.linspace(0, 1, K)[None, :, None]
    g = sent*.55 + np.array([0, 0, -.30]) + tufo*.35
    pts = P[:, None] - N[:, None]*.003 + tam[:, None, None]*(d0[:, None]*t + g[:, None]*t*t*.55 + fio[:, None]*.05*t**3)
    h = bpy.data.hair_curves.new('pelo'); h.add_curves([K]*n)
    h.position_data.foreach_set('vector', pts.reshape(-1).astype(np.float32))
    grosso = np.where(comp > .05, .00135, .0010)[:, None]*(.7+.6*rng.random((n, 1)))
    raio = (1.6 if DENS < 100000 else 1)*grosso*np.array([1, 1, .92, .75, .5, .08])[None]
    a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', raio.reshape(-1).astype(np.float32))
    # cor: dorso quase preto, ventre e focinho mais pardos, fios grisalhos
    ton = np.clip(.38 + .50*(-N[:, 2])*.5 + .28*tufo[:, 1] + .12*rng.normal(size=n), 0, 1)
    gris = (rng.random(n) < .07)
    esc, par, cz = np.array([.007,.006,.008]), np.array([.040,.021,.014]), np.array([.15,.13,.12])
    cor = esc*(1-ton[:, None]) + par*ton[:, None]; cor[gris] = cz*(.6+.5*rng.random((gris.sum(), 1)))
    a = h.attributes.new('cor', 'FLOAT_COLOR', 'CURVE'); a.data.foreach_set('color', np.c_[cor, np.ones(n)].reshape(-1).astype(np.float32))
    m = bpy.data.materials.new('pelo'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'cor'
    hb = nt.nodes.new('ShaderNodeBsdfHairPrincipled'); hb.parametrization = 'COLOR'
    hb.inputs['Roughness'].default_value = .38; hb.inputs['Radial Roughness'].default_value = .5
    sa = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(at.outputs['Color'], hb.inputs['Color']); nt.links.new(hb.outputs[0], sa.inputs['Surface'])
    h.materials.append(m); o = bpy.data.objects.new('pelo', h); cena.collection.objects.link(o)
# no tronco e no pescoco a cadeia sobe ate a cabeca, mas o pelo cai para tras
EIXO_INV = np.zeros(len(esferas), bool); i0 = 0
for nome, pts in CORPO.items():
    m = 1+sum(max(2, int(np.linalg.norm(b[:3]-a[:3])/(.22*min(a[3], b[3])))) for a, b in zip(pts, pts[1:]))
    EIXO_INV[i0:i0+m] = any(nome.startswith(k) for k in ('tronco','peito','pescoco','cranio','focinho','mandibula','testa','bochecha')); i0 += m

# ---------- trapos vermelhos do companheiro transformado ----------
def pano(nome, mat, cadeias, dentro, folga, dobras=.03, furo=.52):
    """Pano justo ao corpo: copia a pele de um trecho, afasta, franze e rasga a borda."""
    me = corpo.data; co_ = np.array([v.co[:] for v in me.vertices]); no = np.array([v.normal[:] for v in me.vertices])
    perto = np.empty(len(co_), int)
    for i in range(0, len(co_), 20000):
        perto[i:i+20000] = (np.linalg.norm(co_[i:i+20000, None]-esferas[None, :, :3], axis=2)-esferas[None, :, 3]).argmin(1)
    fica = np.isin(DONO[perto], [k for k, n in enumerate(CORPO) if n.startswith(cadeias)])
    r1 = np.array([ruido(p, 9, 2)[0] for p in co_]); r2 = np.array([ruido(p*np.array([1, 1, .25]), 34, 5)[0] for p in co_])
    fica &= dentro(co_, .10*r1 + .09*r2) & (np.array([ruido(p, 11, 21)[1] for p in co_]) < furo)   # borda em tiras e alguns furos
    dobra = np.array([ruido(p*np.array([1, 1, .35]), 19, 7)[2] for p in co_])
    q = co_ + no*(folga + dobras*dobra)[:, None]
    fs = [p.vertices[:] for p in me.polygons if fica[list(p.vertices)].all()]
    us = np.unique(np.array(fs)); novo = -np.ones(len(co_), int); novo[us] = np.arange(len(us))
    o = objeto(nome, q[us], [[novo[k] for k in f_] for f_ in fs], mat); modificar(o, 'SMOOTH', factor=.5, iterations=3); modificar(o, 'SOLIDIFY', thickness=.006)
    COBERTO.append(co_[us])
COBERTO = []
DONO = np.concatenate([np.full(1+sum(max(2, int(np.linalg.norm(b[:3]-a[:3])/(.22*min(a[3], b[3])))) for a, b in zip(p, p[1:])), k) for k, p in enumerate(CORPO.values())])
if TRANSFORMADO:
    pano('bombacha', material('bombacha', (.075, .062, .050), .95), ('perna', 'cintura', 'tronco'),
         lambda p, r: (p[:, 2]+.45*p[:, 0] < 1.02+.25*r) & (p[:, 2] > .60+r), .030)
    # faixa vermelha na cintura e lenco no pescoco, por cima da juba
    pano('faixa', PANO, ('cintura', 'tronco'), lambda p, r: abs(p[:, 2]+.45*p[:, 0]-1.02) < .042+.12*r, .042, .02, 2)
    pano('lenco', PANO, ('pescoco', 'peito', 'trapezio', 'tronco'),
         lambda p, r: abs((p[:, 0]-.44)*.80+(p[:, 2]-1.60)*.50) < .062+.30*r, .115, .04, 2)

if not PELADO:
    pelagem(corpo, DENS)
    for o in [o for o in bpy.data.objects if o.name.startswith('orelha')]: pelagem(o, 160000, orelha=True)

# ---------- luz e camera ----------
def area(p, alvo, forca, cor, tam):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = forca; l.color = cor; l.size = tam; o = bpy.data.objects.new('l', l)
    o.location = p; o.rotation_euler = (Vector(alvo)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); cena.collection.objects.link(o)
area((3.4,-1.5,1.5), (.4,0,1.3), 230, (1,.55,.25), .7)    # fogueira, pela frente
area((1.5,2.6,2.7), (.2,0,1.3), 480, (1,.42,.14), .8)      # contorno quente
area((-2.6,1.9,3.2), (0,0,1.3), 380, (.40,.55,1), .9)      # lua, por tras
area((-1.8,-3.6,2.4), (0,0,1.1), 60, (.55,.62,.95), 3)     # preenchimento frio
mu = bpy.data.worlds.new('m'); cena.world = mu; mu.use_nodes = True
mu.node_tree.nodes['Background'].inputs[0].default_value = (.10,.09,.14,1); mu.node_tree.nodes['Background'].inputs[1].default_value = .45
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); cena.collection.objects.link(co); cena.camera = co
giro = math.radians(24); alvo = Vector((.16, 0, 1.08)); dirc = Vector((math.sin(giro), -math.cos(giro), .10)).normalized()
co.location = alvo + dirc*8; co.rotation_euler = (-dirc).to_track_quat('-Z', 'Y').to_euler()
cam.ortho_scale = 2.45
r = cena.render; r.engine = 'CYCLES'; r.resolution_x = r.resolution_y = ALTURA; r.film_transparent = True
cena.cycles.samples = AMOSTRAS; cena.cycles.use_denoising = True; cena.cycles.max_bounces = 6
cena.view_settings.view_transform = 'AgX'; cena.view_settings.look = 'AgX - Medium High Contrast'; cena.view_settings.exposure = .3
for a in sys.argv:
    if a.startswith('--janela='):   # x0,x1,y0,y1 em fracoes, para conferir um detalhe
        r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = map(float, a[9:].split(',')); r.use_border = r.use_crop_to_border = True
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = SAIDA
bpy.ops.render.render(write_still=True)

# ---------- brilho do olho, recorte e medida ----------
from PIL import Image
from bpy_extras.object_utils import world_to_camera_view
im = np.asarray(Image.open(SAIDA).convert('RGBA')).astype(np.float32)/255
if r.use_border: Image.open(SAIDA).save(NOME + '.png'); sys.exit()
def na_tela(p): q = world_to_camera_view(cena, co, Vector(p)); return q.x*ALTURA, (1-q.y)*ALTURA
ox, oy = na_tela(cabeca((.80, -.098, 1.908))); yy, xx = np.mgrid[:ALTURA, :ALTURA]
b = np.exp(-np.hypot(xx-ox, yy-oy)/(ALTURA*.013))[:, :, None]*.9
cor = np.array([1, .10, .04] if TRANSFORMADO else [1, .36, .06], np.float32)
im[:, :, :3] = 1-(1-im[:, :, :3])*(1-cor*b)
im = Image.fromarray((im*255+.5).clip(0, 255).astype(np.uint8), 'RGBA')
x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255*(a > 10)).getbbox()
im = im.crop((x0, y0, x1, y1)); im.save(os.path.join(RAIZ, f'public/arte/{NOME}.webp'), quality=90, method=6)
ind = os.path.join(RAIZ, 'src/arte/figuras.json'); med = json.load(open(ind))
pe = (na_tela((.02, 0, 0))[0]-x0)/(x1-x0)   # apoio: meio entre os dois pes
med[NOME] = {'w': im.width, 'h': im.height, 'pe': round(pe, 3), 'escala': round(im.height/228, 3)}   # 228 = altura no desenho
open(ind, 'w').write(json.dumps(med, indent=1) + '\n'); print(NOME, med[NOME])
