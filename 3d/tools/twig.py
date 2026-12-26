"""꽃가지, 잎가지 그림 만들기. 꽃잎과 잎을 하나하나 입체로 만들어 블렌더로 찍는다. 색(투명) + 법선."""
import sys, os, math, numpy as np, bpy
from mathutils import Vector, Matrix, Euler
rng = np.random.default_rng(int(os.environ.get('SEED', '3')))
def sheet(w, L, nx, ny, cup, curl, fold, notch=0., wav=0., ph=0.):
    """w(t): 반폭. 잎 한 장의 점과 면"""
    P = []; UV = []
    for j in range(ny + 1):
        t = j / ny
        for i in range(nx + 1):
            s = i / nx * 2 - 1; hw = w(t); x = s * hw; y = t * L - notch * L * max(0, 1 - abs(s) * 2.6) * t ** 6 - (abs(s) ** 2.2) * notch * .4 * L * t ** 5
            z = cup * (s * s) * hw + curl * t * t * L + fold * abs(s) * hw + wav * math.sin(t * 9 + ph + s * 2) * hw * abs(s)
            P.append((x, y, z)); UV.append((s, t))
    Q = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    return np.array(P), Q, np.array(UV)
class B:
    def __init__(s): s.v = []; s.f = []; s.c = []; s.r = []; s.n = 0; s.rank = 0.
    def add(s, P, Q, C, M):
        A = np.array(M); s.v.append(P @ A[:3, :3].T + A[:3, 3]); s.f.append(np.asarray(Q, np.int32) + s.n); s.c.append(np.broadcast_to(C, (len(P), 3))); s.r.append(np.full(len(P), s.rank)); s.n += len(P)
    def put(s, o, M):
        for P, Q, C in o: s.add(P, Q, C, M)
    def pack(s): return [(np.concatenate(s.v), np.concatenate(s.f), np.concatenate(s.c))]
    def tube(s, pts, r0, r1, col, k=6):
        pts = [Vector(p) for p in pts]; P = []; C = []
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); a = d.orthogonal().normalized(); b = d.cross(a); t = i / (len(pts) - 1); r = r0 + (r1 - r0) * t
            for j in range(k): q = j / k * 2 * math.pi; P.append(p + a * math.cos(q) * r + b * math.sin(q) * r); C.append([c * (1 + rng.normal() * .08) for c in col])
        Q = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(pts) - 1) for j in range(k)]
        s.add(np.array([list(p) for p in P]), Q, np.array(C), Matrix())
    def mesh(s, name, rough=.6):
        me = bpy.data.meshes.new(name); V = np.concatenate(s.v).astype(np.float32); F = np.concatenate(s.f); C = np.concatenate(s.c); R = np.concatenate(s.r); nf = len(F)
        me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(nf * 4); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(nf); me.polygons.foreach_set('loop_start', np.arange(nf, dtype=np.int32) * 4); me.update(calc_edges=True); me.shade_smooth()
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.hstack([np.clip(C, 0, 1), np.ones((len(C), 1))]).astype(np.float32).ravel()); cr = me.color_attributes.new('Rank', 'FLOAT_COLOR', 'POINT'); cr.data.foreach_set('color', np.stack([R, R, R, np.ones_like(R)], 1).astype(np.float32).ravel())
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = .0; me.materials.append(m); return o
def blossom(b, M, sc, open_=1., hue=0.):
    base = np.array([.90, .56, .66]); tip = np.array([.965, .86, .90]) + np.array([0, -.05, -.03]) * hue
    for k in range(5):
        a = k * 2 * math.pi / 5 + rng.normal() * .06; P, Q, UV = sheet(lambda t: .46 * math.sin(min(1, t * 1.02) * math.pi * .60 + .06) ** .8 * (1 - .55 * max(0, t - .72) ** 1.3 / .15) , 1., 6, 6, .35, .10, 0., .13, .05, rng.random() * 6)
        t = UV[:, 1:]; s = np.abs(UV[:, :1]); C = base + (tip - base) * np.clip(t * 1.5, 0, 1) ** .7; C = C * (1 - .05 * np.cos(UV[:, :1] * 22) * (1 - t)) * (1 + rng.normal() * .025)
        lift = (1.02 - open_ * .84) + rng.normal() * .07; b.add(P * sc, Q, C, M @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, .05 * sc, .03 * sc)) @ Matrix.Rotation(lift, 4, 'X'))
    if open_ > .5:
        for k in range(9):
            a = rng.random() * 6.283; l = (.30 + .16 * rng.random()) * sc; e = .55 + .5 * rng.random(); p = M @ Vector((0, 0, .02 * sc)); q = M @ Vector((math.cos(a) * math.sin(e) * l, math.sin(a) * math.sin(e) * l, math.cos(e) * l + .02 * sc)); b.tube([p, (p + q) / 2, q], .008 * sc, .006 * sc, (.95, .80, .82), 3); b.tube([q, q + (q - p) * .11], .024 * sc, .018 * sc, (.88, .62, .16), 4)
        b.tube([M @ Vector((0, 0, -.1 * sc)), M @ Vector((0, 0, .06 * sc))], .07 * sc, .05 * sc, (.62, .28, .22), 6)
def leaf(b, M, sc, c0, c1, w=.26, ny=12, serr=.06):
    P, Q, UV = sheet(lambda t: w * (math.sin(math.pi * min(1, t * .98 + .015) ** .82) ** .9) * (1 + serr * math.sin(t * 70)), 1., 8, ny * 3, .1, -.18 + rng.normal() * .12, .42, 0, .10, rng.random() * 6)
    s = np.abs(UV[:, :1]); t = UV[:, 1:]; vein = np.exp(-(s / .05) ** 2) * .5 + .22 * np.maximum(0, np.cos((t * 13 - s * 3.2) * 2 * math.pi * .5)) ** 8 * (1 - s); C = np.array(c0) + (np.array(c1) - np.array(c0)) * np.clip(t * .6 + s * .5 + rng.normal() * .1, 0, 1); C = C * (1 + vein * .7) * (1 + rng.normal() * .10); b.add(P * sc, Q, C, M)
def maple(b, M, sc, c0, c1):
    """단풍잎: 다섯 갈래"""
    n = 7; ang = [0, .62, -.62, 1.22, -1.22, 1.9, -1.9]; ln = [1., .92, .92, .72, .72, .36, .36]
    for k in range(n):
        P, Q, UV = sheet(lambda t: .155 * (math.sin(math.pi * min(1, t * .95 + .05) ** .62) ** .8 + .10) * (1 + .22 * abs(((t * 9) % 1) - .5)) * (1 - t ** 5), ln[k], 6, 20, .06, -.13 + rng.normal() * .06, .30, 0, .05, rng.random() * 6)
        s = np.abs(UV[:, :1]); t = UV[:, 1:]; vein = np.exp(-(s / .07) ** 2) * .55 + .18 * np.maximum(0, np.cos((t * 9 - s * 2.4) * math.pi)) ** 8; C = np.array(c0) + (np.array(c1) - np.array(c0)) * np.clip(t * .8 + rng.normal() * .15, 0, 1); C = C * (1 + vein * .6) * (1 + rng.normal() * .06); b.add(P * sc, Q, C, M @ Matrix.Rotation(ang[k], 4, 'Z'))
def frame(d, up=None):
    d = Vector(d).normalized(); a = d.orthogonal().normalized(); a = (a * math.cos(rng.random() * 6.28) + d.cross(a) * math.sin(rng.random() * 6.28)).normalized(); c = d.cross(a); return Matrix(((a.x, c.x, d.x, 0), (a.y, c.y, d.y, 0), (a.z, c.z, d.z, 0), (0, 0, 0, 1)))
def twig(kind, seed):
    """-1..1 칸 안에 아래에서 위로 자라는 가지 하나"""
    global rng; rng = np.random.default_rng(seed); b = B(); wood = (.13, .085, .075); FL = []
    if kind == 'cherry':
        for i in range(14): q = B(); blossom(q, Matrix(), 1., 1. if i < 12 else .12, rng.random()); FL.append(q.pack())
    main = [Vector((rng.normal() * .02, -1.0, 0))]; d = Vector((rng.normal() * .1, 1, 0))
    for i in range(9): d = (d + Vector((rng.normal() * .13 - main[-1].x * .35, .05, rng.normal() * .10 - main[-1].z * .3))).normalized(); main.append(main[-1] + d * .185)
    paths = [main]
    for i in range(2, 9):
        for sd in ((1, -1) if kind != 'cherry' or i % 2 else (1 if rng.random() < .5 else -1,)):
            q = [main[i]]; e = Vector((sd * (.8 + rng.random() * .3), .62, rng.normal() * .3)).normalized(); n = int(5 - i * .28) + 1
            for j in range(n): e = (e + Vector((rng.normal() * .15, .07, rng.normal() * .12))).normalized(); q.append(q[-1] + e * .145)
            paths.append(q)
    for k, p in enumerate(paths): b.tube(p, .017 if k == 0 else .010, .006, wood, 6)
    for k, p in enumerate(paths):
        for i in range(1 if k else 2, len(p)):
            for r in range({'cherry': 5, 'cherryleaf': 2, 'maple': 2}[kind]):
                o = p[i] + (p[i] - p[i - 1]) * (rng.random() - .5); ou = Vector((rng.normal(), rng.normal() * .8 + .25, rng.normal() * .9 + .55)).normalized()
                if kind == 'cherry':
                    for g in range(int(3 + rng.random() * 3)):
                        o2 = (ou + Vector((rng.normal(), rng.normal(), rng.normal())) * .55).normalized(); L = .055 + .07 * rng.random(); e = o + o2 * L + Vector((0, -.012, 0)); b.tube([o, e], .0026, .0026, (.40, .42, .16), 3); fd = (o2 + Vector((rng.normal() * .4, rng.normal() * .4, .45))).normalized(); fi = int(rng.integers(0, len(FL))); sc = (.040 + rng.random() * .013) * (1 if fi < 12 else .75); b.put(FL[fi], Matrix.Translation(e) @ frame(fd) @ Matrix.Scale(sc, 4))
                    if rng.random() < .03: leaf(b, Matrix.Translation(o) @ frame(ou) @ Matrix.Rotation(-1.2, 4, 'X'), .11, (.22, .13, .05), (.34, .26, .07), .2)
                elif kind == 'cherryleaf': leaf(b, Matrix.Translation(o) @ Matrix.Rotation(math.atan2(-ou.x, ou.y), 4, 'Z') @ Matrix.Rotation(rng.normal() * .5, 4, 'Y') @ Matrix.Rotation(.2 + rng.normal() * .4, 4, 'X'), .24 + rng.random() * .1, (.05, .13, .018), (.12, .24, .035), .24)
                else:
                    h = rng.random(); c0, c1 = [((.62, .055, .012), (.80, .16, .02)), ((.74, .18, .015), (.85, .36, .04)), ((.42, .02, .012), (.66, .06, .015))][0 if h < .5 else 1 if h < .8 else 2]
                    e = o + ou * .07; b.tube([o, e], .004, .003, (.5, .1, .05), 4); maple(b, Matrix.Translation(e) @ Matrix.Rotation(math.atan2(-ou.x, ou.y) + rng.normal() * .4, 4, 'Z') @ Matrix.Rotation(rng.normal() * .55, 4, 'Y') @ Matrix.Rotation(rng.normal() * .5, 4, 'X'), .19 + rng.random() * .07, c0, c1)
    return b
def needle(b, o, d, L, w, c):
    d = Vector(d).normalized(); sd = d.cross(Vector((0, 0, 1))); sd = (sd.normalized() if sd.length > .05 else Vector((1, 0, 0))) * w; m = o + d * L * .5 + Vector((0, 0, .02 * L)); e = o + d * L; P = [o - sd, o + sd, m + sd * .9, m - sd * .9, e + sd * .15, e - sd * .15]; b.add(np.array([list(p) for p in P]), [(0, 1, 2, 3), (3, 2, 4, 5)], np.array([[x * .55 for x in c]] * 2 + [c] * 2 + [[x * 1.25 for x in c]] * 2), Matrix())
def lump(b, o, r, c):
    """눈 한 덩이"""
    n, m = 7, 5; P = []; sd = rng.random() * 6
    for i in range(m + 1):
        for j in range(n): a = i / m * math.pi; q = j / n * 6.2832; k = r * (1 + .16 * math.sin(q * 3 + sd) * math.sin(a * 2 + sd)); P.append((o[0] + math.sin(a) * math.cos(q) * k, o[1] + math.sin(a) * math.sin(q) * k * .8, o[2] + math.cos(a) * k * .6))
    b.add(np.array(P), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m) for j in range(n)], np.array([c]) * (1 + rng.normal() * .015), Matrix())
def pine(seed, snow):
    global rng; rng = np.random.default_rng(seed); b = B(); wood = (.10, .066, .045); main = [Vector((0, -1.0, 0))]; d = Vector((0, 1, 0))
    for i in range(12): d = (d + Vector((rng.normal() * .06 - main[-1].x * .3, 0, rng.normal() * .04))).normalized(); main.append(main[-1] + d * .155)
    paths = [(main, .020)]
    for i in range(1, 12):
        for sd in (1, -1):
            q = [main[i]]; e = Vector((sd * (.86 + rng.random() * .2), .55 + rng.random() * .2, rng.normal() * .18)).normalized(); n = max(2, int(6.6 - i * .42)); 
            for j in range(n): e = (e + Vector((rng.normal() * .08, .05, rng.normal() * .07))).normalized(); q.append(q[-1] + e * .125)
            paths.append((q, .010))
            if n > 3:
                for k in (1, 2, 3):
                    if k < n - 1:
                        for s2 in (1, -1): q2 = [q[k]]; f = (e * .75 + Vector((-e.y, e.x, 0)) * s2 * .75).normalized(); q2 += [q[k] + f * .10, q[k] + f * .19]; paths.append((q2, .006))
    for p, r in paths: b.tube(p, r, r * .4, wood, 5)
    for p, r in paths:
        for i in range(len(p) - 1):
            n = int((p[i + 1] - p[i]).length * 330); dd = (p[i + 1] - p[i]).normalized(); s1 = dd.orthogonal().normalized(); s2 = dd.cross(s1)
            for k in range(n):
                o = p[i].lerp(p[i + 1], rng.random()); a = rng.random() * 6.283; e = dd * (.55 + .5 * rng.random()) + (s1 * math.cos(a) + s2 * math.sin(a)) * .8; h = rng.random(); needle(b, o, e, .085 + .045 * rng.random(), .0032, (.020 + .03 * h, .062 + .05 * h, .030 + .012 * h))
            if snow:
                if rng.random() < (.50 if r > .008 else .30):
                    o = p[i].lerp(p[i + 1], .5); q0 = .030 + .030 * rng.random(); L = (p[i + 1] - p[i]).length
                    for k in range(-2, 3): lump(b, tuple(o + dd * k * L * .24 + Vector((rng.normal() * .006, .010 + rng.normal() * .005, .035))), q0 * (1.05 - .16 * abs(k)) * (.85 + .3 * rng.random()), (.86, .91, .98))
    return b
def palm(seed):
    """야자 잎 한 장: 폭 2, 길이 4 (아래가 줄기 쪽)"""
    global rng; rng = np.random.default_rng(seed); b = B(); n = 58; pt = lambda t: Vector((.10 * math.sin(t * 2.2 + seed), -1.98 + 3.9 * t, .05 * math.sin(t * 3)))
    b.tube([pt(i / 30) for i in range(31)], .034, .006, (.30, .31, .08), 7)
    for i in range(n):
        t = .10 + .895 * (i / (n - 1)) ** .94
        for sd in (1, -1):
            if rng.random() < .025: continue
            o = pt(t); L = (.97 * math.sin(math.pi * min(1, (t * .90 + .10)) ** .72) ** .55 + .06) * (.90 + .16 * rng.random()); an = lerp_(1.02, .20, t ** 1.6) + rng.normal() * .05; h = rng.random(); dry = rng.random() < .05
            P, Q, UV = sheet(lambda q: .026 * (min(1, q * 7 + .35)) * (1 - q ** 2.4) ** .8 + .001, L, 2, 16, .0, 0, .55, 0, .10, rng.random() * 6); y = P[:, 1] / L; P[:, 0] += sd * (-.10 * L * y ** 2); P[:, 2] += -.10 * L * y ** 2 + rng.normal() * .03 * y
            c0, c1 = ((.045, .115, .020), (.13, .235, .040)) if not dry else ((.22, .16, .05), (.34, .25, .09)); C = np.array(c0) + (np.array(c1) - np.array(c0)) * np.clip(UV[:, 1:] * .7 + h * .35, 0, 1); C = C * (1 + .5 * np.exp(-(UV[:, :1] / .14) ** 2)) * (1 + rng.normal() * .08); C = np.where(UV[:, 1:] > .94, np.array([.26, .19, .07]), C)
            b.add(P, Q, C, Matrix.Translation(o) @ Matrix.Rotation(-sd * an, 4, 'Z') @ Matrix.Rotation(sd * .25 + rng.normal() * .1, 4, 'Y'))
    return b
def lerp_(a, b, t): return a + (b - a) * t
def scene(res, half):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = int(os.environ.get('SPP', '48')); s.cycles.use_denoising = False; s.cycles.max_bounces = 6; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = res; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.threads_mode = 'FIXED'; s.render.threads = 4
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = half * 2; o = bpy.data.objects.new('c', c); o.location = (0, 0, 10); s.collection.objects.link(o); s.camera = o
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0; return s
def shoot(s, out, objs):
    s.render.filepath = out + '_c.png'; bpy.ops.render.render(write_still=True)
    m = bpy.data.materials.new('N'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); g = nt.nodes.new('ShaderNodeNewGeometry'); a = nt.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); e = nt.nodes.new('ShaderNodeEmission'); u = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(g.outputs['Normal'], a.inputs[0]); nt.links.new(a.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], u.inputs[0])
    for o in objs: o.data.materials[0] = m
    s.view_settings.view_transform = 'Raw'; s.cycles.samples = 8; s.render.filepath = out + '_n.png'; bpy.ops.render.render(write_still=True)
def litter(kind, n, half):
    b = B(); V = []
    for i in range(10):
        q = B()
        if kind == 'petal':
            P, Q, UV = sheet(lambda t: .46 * math.sin(min(1, t * 1.02) * math.pi * .60 + .06) ** .8 * (1 - .55 * max(0, t - .72) ** 1.3 / .15), 1., 6, 7, .35 + rng.normal() * .2, .12 + rng.normal() * .12, 0., .13, .06, rng.random() * 6); t = UV[:, 1:]; C = np.array([.90, .60, .69]) + (np.array([.97, .84, .885]) - np.array([.90, .60, .69])) * np.clip(t * 1.6, 0, 1) ** .7; q.add(P - [0, .5, 0], Q, C, Matrix())
        else:
            c0, c1 = [((.50, .045, .012), (.66, .13, .02)), ((.62, .17, .015), (.74, .33, .04)), ((.33, .02, .012), (.52, .05, .015)), ((.30, .13, .05), (.42, .22, .08))][i % 4]; maple(q, Matrix(), 1., c0, c1)
        V.append(q.pack())
    for i in range(n):
        rk = (i + .5) / n; sc = {'petal': .0145, 'maple': .05}[kind] * (.8 + .45 * rng.random()); x, y = (rng.random(2) * 2 - 1) * half; z = (1 - rk) * {'petal': .02, 'maple': .06}[kind]; M = Matrix.Rotation(rng.random() * 6.283, 4, 'Z') @ Matrix.Rotation(rng.normal() * .28, 4, 'X') @ Matrix.Rotation(rng.normal() * .28 + (math.pi if rng.random() < .3 else 0), 4, 'Y') @ Matrix.Scale(sc, 4); b.rank = rk; o = V[int(rng.integers(0, 10))]
        for ox in (-2, 0, 2):
            for oy in (-2, 0, 2):
                if abs(x + ox * half) < half * 1.12 and abs(y + oy * half) < half * 1.12: b.put(o, Matrix.Translation((x + ox * half, y + oy * half, z)) @ M)
    return b
def emit(s, out, objs, node, spp=8):
    m = bpy.data.materials.new('E'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = node; e = nt.nodes.new('ShaderNodeEmission'); u = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(a.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], u.inputs[0])
    for o in objs: o.data.materials[0] = m
    s.view_settings.view_transform = 'Raw'; s.cycles.samples = spp; s.render.filepath = out; bpy.ops.render.render(write_still=True)
if __name__ == '__main__' and sys.argv[1].startswith('litter'):
    kind, out, res = sys.argv[1].split(':')[1], sys.argv[2], int(sys.argv[3]); half = {'petal': .5, 'maple': .9}[kind]; s = scene(res, half); objs = [litter(kind, {'petal': 6500, 'maple': 1500}[kind], half).mesh('l')]
    shoot(s, out, objs); emit(s, out + '_r.png', objs, 'Rank'); print('ok', len(objs[0].data.polygons)); sys.exit()
if __name__ == '__main__':
    kind, out, res = sys.argv[1], sys.argv[2], int(sys.argv[3]); s = scene(res, 2.0); objs = []
    for i in range(4):
        if kind == 'palm':
            if i < 2: o = palm(3 + i * 8).mesh(f't{i}'); o.location = (-1 + 2 * i, 0, i * 3); objs.append(o)
            continue
        o = (pine(10 + i * 7, kind == 'pinesnow') if kind[:4] == 'pine' else twig(kind, 10 + i * 7)).mesh(f't{i}'); o.location = (-1 + 2 * (i % 2), 1 - 2 * (i // 2), i * 3 - 6); objs.append(o)
    s.camera.location.z = 20; shoot(s, out, objs); print('ok', sum(len(o.data.polygons) for o in objs))
