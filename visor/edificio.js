// Edificio Góngora en 3D. Medidas sacadas del plano de la vivienda 4ºB (planta 4ª completa) y alturas de la infografía
// de fachada. Las coordenadas de planta son las del plano: 40,2 unidades = 1 m, con la medianera en y = 893.
import * as T from "./lib/three-visor.min.js";

const ESC = 40.2, BAJO = 4, PISO = 3.12;
export const PLANTAS = 7;
// Esquina de la medianera en la avenida y giro del edificio, en metros este/norte (ver entorno.json)
export const SITIO = { x: 8, n: -38, giro: Math.atan2(24, 16) };

const m = ([x, y]) => [(x - 63) / ESC, (893 - y) / ESC];
const nivel = (f) => BAJO + (f - 1) * PISO;
const xAv = (y) => 585 - (y - 53) / 1.475;   // línea de fachada de la avenida
const xPe = (y) => 884 + (y - 90) / 2.871;   // línea de fachada de la calle peatonal

const CASCO = [[63, 893], [1125, 893], [1147, 845], [884, 90], [585, 53], [55, 835]];
const FORJADO = [[63, 893], [1125, 893], [1147, 845], [884, 90], [585, 53], [423, 292], [423, 333], [395, 333], [55, 835]];
const ZOCALO = [[63, 893], [1255, 893], [1270, 850], [1014, 106], [585, 53], [55, 835]];
const NUCLEO = [[562, 893], [752, 893], [752, 580], [622, 580], [622, 712], [562, 712]];

// Contorno interior de cada vivienda. En 1ª a 3ª el reparto A/B/C es orientativo: no hay plano publicado.
const ALTA = {
  A: [[63, 893], [562, 893], [562, 712], [622, 712], [622, 578], [692, 578], [692, 165], [716, 165], [716, 69], [585, 53], [423, 292], [423, 333], [395, 333], [55, 835]],
  B: [[752, 893], [1125, 893], [1147, 845], [884, 90], [716, 69], [716, 165], [692, 165], [692, 580], [752, 580]],
};
const BAJA = {
  A: [[63, 893], [562, 893], [562, 712], [622, 712], [622, 578], [692, 578], [692, 333], [395, 333], [55, 835]],
  B: [[752, 893], [1125, 893], [1147, 845], [xPe(345), 345], [692, 345], [692, 580], [752, 580]],
  C: [[692, 333], [xPe(333), 333], [884, 90], [585, 53], [423, 292], [423, 333]],
};
const ATICO = {
  A: [[520, 700], [692, 700], [692, 148], [556, 131], [388, 378], [520, 378]],
  B: [[692, 700], [692, 880], [1095, 880], [1105, 815], [880, 172], [692, 148]],
};
const plantaDe = (f) => (f === 7 ? ATICO : f > 3 ? ALTA : BAJA);

/* ---------- Texturas dibujadas ---------- */
function lienzo(w, h, dibuja, rx = 1, ry = 1) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  dibuja(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const azar = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const moteado = (base, var_, junta) => (g, w, h) => {
  const r = azar(7);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${r() > .5 ? "255,255,255" : "60,62,66"},${r() * var_})`; g.fillRect(r() * w, r() * h, 2, 2); }
  if (junta) { g.strokeStyle = junta; g.lineWidth = 1.5; g.strokeRect(0, 0, w, h); }
};

export function materiales() {
  const std = (o) => new T.MeshStandardMaterial({ roughness: .85, ...o });
  return {
    granito: std({ map: lienzo(256, 256, moteado("#dcdad4", .16, "rgba(70,72,76,.45)"), 1 / 1.6, 1 / 1.56) }),
    canto: std({ color: 0xe4e2dc }),
    dintel: std({ map: lienzo(256, 256, moteado("#97968f", .3), 1, 1) }),
    crema: std({ color: 0xe3d9c6 }),
    techo: std({ color: 0x5c5751 }),
    suelo: std({ color: 0xb9b3a8 }),
    zinc: std({ metalness: .35, roughness: .55, map: lienzo(64, 64, (g, w, h) => { g.fillStyle = "#6d747a"; g.fillRect(0, 0, w, h); g.fillStyle = "#4c5257"; g.fillRect(0, 0, 5, h); g.fillStyle = "#8b9298"; g.fillRect(5, 0, 3, h); }, 2, 1) }),
    metal: std({ color: 0x595d61, metalness: .4, roughness: .5 }),
    vidrio: std({ color: 0x3e5260, metalness: .75, roughness: .08, envMapIntensity: 1.5 }),
    cortina: std({ color: 0xe9e3d6, roughness: .5, emissive: 0xffc98a, emissiveIntensity: 0 }),
    tienda: std({ color: 0x8fa3ad, metalness: .6, roughness: .1, emissive: 0xffd9a0, emissiveIntensity: .12 }),
    cristal: std({ color: 0xbfe0ea, transparent: true, opacity: .28, roughness: .05, depthWrite: false, side: T.DoubleSide }),
    barras: std({ side: T.DoubleSide, alphaToCoverage: true, metalness: .3, map: lienzo(32, 32, (g, w, h) => { g.fillStyle = "#54585c"; g.fillRect(11, 0, 10, h); }, 1 / .13, 1) }),
  };
}

/* ---------- Constructor de geometría: junta todo por material ---------- */
export class Obra {
  constructor() { this.cubos = new Map(); }
  _b(k) { if (!this.cubos.has(k)) this.cubos.set(k, { p: [], n: [], u: [] }); return this.cubos.get(k); }
  // Triángulo con normal conocida: se corrige el sentido si hace falta
  tri(k, a, b, c, n, ua, ub, uc) {
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
    if ((y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    const o = this._b(k); o.p.push(...a, ...b, ...c); o.n.push(...n, ...n, ...n); o.u.push(...ua, ...ub, ...uc);
  }
  quad(k, a, b, c, d, n, ua = [0, 0], ub = [1, 0], uc = [1, 1], ud = [0, 1]) { this.tri(k, a, b, c, n, ua, ub, uc); this.tri(k, a, c, d, n, ua, uc, ud); }
  // Cara vertical entre dos puntos de planta
  cara(k, p, q, y0, y1, n) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    this.quad(k, [p[0], y0, -p[1]], [q[0], y0, -q[1]], [q[0], y1, -q[1]], [p[0], y1, -p[1]], [n[0], 0, -n[1]], [0, y0], [L, y0], [L, y1], [0, y1]);
  }
  tapa(k, pol, y, arriba = true, huecos = []) {
    const v = pol.map((p) => new T.Vector2(...p)), hs = huecos.map((h) => h.map((p) => new T.Vector2(...p)));
    const todos = [...pol, ...huecos.flat()], n = [0, arriba ? 1 : -1, 0];
    for (const t of T.ShapeUtils.triangulateShape(v, hs)) { const [a, b, c] = t.map((i) => [todos[i][0], y, -todos[i][1]]); this.tri(k, a, b, c, n, ...t.map((i) => todos[i])); }
  }
  lados(k, pol, y0, y1) {
    const s = T.ShapeUtils.area(pol.map((p) => new T.Vector2(...p))) > 0 ? 1 : -1;
    pol.forEach((p, i) => { const q = pol[(i + 1) % pol.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; this.cara(k, p, q, y0, y1, [s * (q[1] - p[1]) / L, -s * (q[0] - p[0]) / L]); });
  }
  prisma(pol, y0, y1, lado, arriba = lado, abajo = null) { this.lados(lado, pol, y0, y1); if (arriba) this.tapa(arriba, pol, y1); if (abajo) this.tapa(abajo, pol, y0, false); }
  // Caja a lo largo de p→q entre s0 y s1 (m), desde d0 a d1 hacia fuera
  caja(k, p, q, s0, s1, d0, d1, y0, y1) {
    if (s1 - s0 < .01 || y1 - y0 < .01) return;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [u[1], -u[0]];
    const e = (s, d) => [p[0] + u[0] * s + n[0] * d, p[1] + u[1] * s + n[1] * d];
    this.prisma([e(s0, d0), e(s0, d1), e(s1, d1), e(s1, d0)], y0, y1, k, k, k);
  }
  baranda(k, pts, y, h = 1) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [p, q] = [pts[i], pts[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      this.cara(k, p, q, y, y + h, [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]);
      if (k === "barras") this.caja("metal", p, q, 0, L, -.03, .03, y + h, y + h + .05);
    }
  }
  // Muro con ventanas de suelo a dintel. huecos: [inicio, fin] en metros desde p
  muro(p, q, y0, y1, huecos = [], o = {}) {
    const { mat = "granito", dintel = .5, alto = 2.3, reja = true, semilla = 1, vidrio = "vidrio" } = o;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), g = .35, r = azar(semilla * 7919 + 13);
    let s = 0;
    for (const [a, b] of [...huecos].sort((x, y) => x[0] - y[0])) {
      this.caja(mat, p, q, s, a, -g, 0, y0, y1);
      const yt = y0 + alto;
      this.caja("dintel", p, q, a, b, -g, -.06, yt, Math.min(yt + dintel, y1));
      this.caja(mat, p, q, a, b, -g, 0, yt + dintel, y1);
      const u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [u[1], -u[0]], e = (t, d) => [p[0] + u[0] * t + n[0] * d, p[1] + u[1] * t + n[1] * d];
      const hojas = Math.max(2, Math.round((b - a) / 1.1));
      for (let i = 0; i < hojas; i++) {
        const t0 = a + (b - a) * i / hojas, t1 = a + (b - a) * (i + 1) / hojas;
        this.cara(vidrio === "vidrio" && r() < .42 ? "cortina" : vidrio, e(t0, -.24), e(t1, -.24), y0, yt, n);
        this.caja("metal", p, q, Math.max(a, t0 - .035), t0 + .035, -.26, -.19, y0, yt);
      }
      this.caja("metal", p, q, b - .05, b, -.26, -.19, y0, yt); this.caja("metal", p, q, a, b, -.26, -.19, yt - .06, yt);
      if (reja) this.baranda("barras", [e(a, -.05), e(b, -.05)], y0);
      s = b;
    }
    this.caja(mat, p, q, s, L, -g, 0, y0, y1);
  }
  mallas(mats, sombra = true) {
    const g = new T.Group();
    for (const [k, o] of this.cubos) {
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(o.p, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(o.n, 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(o.u, 2));
      const me = new T.Mesh(geo, mats[k]); me.castShadow = sombra && k !== "cristal"; me.receiveShadow = true; g.add(me);
    }
    return g;
  }
}

// Ensancha (d > 0) o encoge un polígono
export function desplaza(pol, d) {
  const s = T.ShapeUtils.area(pol.map((p) => new T.Vector2(...p))) > 0 ? 1 : -1, N = pol.length;
  const nor = pol.map((p, i) => { const q = pol[(i + 1) % N], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [s * (q[1] - p[1]) / L, -s * (q[0] - p[0]) / L]; });
  return pol.map((p, i) => { const a = nor[(i + N - 1) % N], b = nor[i], k = d / Math.max(.35, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
}

// Tramos de fachada de una planta, recorridos con el exterior a la derecha. huecos en coordenada del plano (eje "x" o "y")
function fachada(alta) {
  const av = (y) => [xAv(y), y], pe = (y) => [xPe(y), y];
  const t2 = alta ? 490 : 407, t3 = alta ? 709 : 638, r3 = alta ? [182, 733] : [226, 664];
  const ventAv = alta ? [[540, 598], [625, 690]] : [[429, 485], [533, 586]];
  return [
    { p: [1062, 893], q: [1055, 762], eje: 1, h: [[780, 872]], crema: 1 },
    { p: [1055, 762], q: pe(745), crema: 1 },
    { p: pe(745), q: pe(490), eje: 1, h: [[538, 602], [647, 712]] },
    { p: pe(490), q: [960, 490], crema: 1 },
    { p: [960, 490], q: [960, 393], eje: 1, h: [[428, 472]], crema: 1 },
    { p: [960, 393], q: pe(385), crema: 1 },
    { p: pe(385), q: pe(150), eje: 1, h: [[180, 248], [302, 369]] },
    { p: pe(150), q: [520, 150], eje: 0, h: [[730, 868], [536, 674]] },
    { p: av(150), q: [423, 292], eje: 1, h: [[188, 256]] },
    { p: [423, 292], q: [423, t2], eje: 1, h: alta ? [[350, 388], [428, 466]] : [[345, 392]] },
    { p: [423, t2], q: av(t2), crema: 1 },
    { p: av(t2), q: av(t3), eje: 1, h: ventAv },
    { p: av(t3), q: r3, crema: 1 },
    { p: r3, q: [r3[0], 893], eje: 1, h: [[alta ? 764 : 700, 870]], crema: 1 },
  ];
}

export function construye(mats) {
  const o = new Obra(), M = (l) => l.map(m);

  // Planta baja comercial, retranqueada bajo la losa
  const local = desplaza(M(ZOCALO), -.9);
  for (let i = 0; i < local.length; i++) {
    const p = local[i], q = local[(i + 1) % local.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), h = [];
    if (i !== 0 && L > 4) { const n = Math.floor(L / 4.3), paso = L / n; for (let j = 0; j < n; j++) h.push([j * paso + .65, (j + 1) * paso - .65]); }
    o.muro(p, q, 0, BAJO - .5, h, { mat: "crema", dintel: .3, alto: 2.9, reja: false, vidrio: "tienda" });
  }
  M(ZOCALO).forEach((p, i, l) => { // pilares del soportal
    if (i === 0) return; const q = l[(i + 1) % l.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 3) return;
    const n = Math.round(L / 5.2); for (let j = 0; j <= n; j++) { const s = Math.min(L - .5, Math.max(0, j * L / n - .25)); o.caja("crema", p, q, s, s + .5, -.6, -.1, 0, BAJO - .5); }
  });
  o.prisma(M(ZOCALO), BAJO - .5, BAJO, "canto", "suelo", "techo");
  // Terraza de la planta 1ª sobre los locales, hacia la calle peatonal
  o.baranda("barras", M([[1255, 893], [1270, 850], [1014, 106], [884, 90]]).map((p) => p), BAJO + .35, .75);
  M([[1255, 893], [1270, 850], [1014, 106], [884, 90]]).forEach((p, i, l) => { if (l[i + 1]) o.caja("canto", p, l[i + 1], 0, Math.hypot(l[i + 1][0] - p[0], l[i + 1][1] - p[1]), -.2, 0, BAJO, BAJO + .35); });

  for (let f = 1; f <= 6; f++) {
    const y = nivel(f), y1 = y + PISO - .42, alta = f > 3;
    if (f > 1) o.prisma(M(FORJADO), y - .42, y, "canto", "suelo", "techo");
    for (const [i, t] of fachada(alta).entries()) {
      const p = m(t.p), q = m(t.q), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const h = (t.h || []).map((ab) => ab.map((v) => L * (v - t.p[t.eje]) / (t.q[t.eje] - t.p[t.eje])).sort((a, b) => a - b));
      o.muro(p, q, y, y1, h, { mat: t.crema ? "crema" : "granito", dintel: .4, reja: !t.crema && i !== 7, semilla: f * 31 + i });
    }
    o.caja("granito", m([63, 893]), m([1125, 893]), 0, 26.4, -.3, 0, y - .42, y1); // medianera
    // Barandillas de las terrazas
    const t2 = alta ? 490 : 407, t3 = alta ? 709 : 638;
    o.baranda("barras", M([[xAv(150), 150], [585, 53], [884, 90], [xPe(150), 150]]).reverse(), y);
    o.baranda("barras", M([[423, 333], [395, 333], [xAv(t2), t2]]).reverse(), y);
    o.baranda("barras", M([[xAv(t3), t3], [55, 835], [63, 893]]).reverse(), y);
    o.baranda("barras", M([[xPe(385), 385], [xPe(490), 490]]).reverse(), y);
    o.baranda("barras", M([[xPe(745), 745], [1147, 845], [1125, 893]]).reverse(), y);
    // Celosías de lamas
    const lamas = (a, b, x) => { const p = m([x(a), a]), q = m([x(b), b]), L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let s = 0; s < L; s += .19) o.caja("metal", p, q, s, s + .06, -.09, .09, y, y1); };
    lamas(alta ? 432 : 361, alta ? 488 : 406, xAv); if (!alta) lamas(663, 710, xAv);
    lamas(448, 489, xPe);
    // Columnas redondas de la esquina y separación entre terrazas
    for (const c of [[598, 122], [879, 139]]) { const [x, z] = m(c); o.prisma([...Array(14)].map((_, i) => [x + .2 * Math.cos(i * Math.PI / 7), z + .2 * Math.sin(i * Math.PI / 7)]), y, y1, "crema", null); }
    if (alta) { const p = m([716, 72]), q = m([716, 150]); o.caja("canto", p, q, 0, 1.94, -.07, .07, y, y1); }
  }

  // Cubierta: peto de granito, barandilla de vidrio y áticos de zinc
  const yc = nivel(7);
  o.prisma(M(CASCO), yc - .42, yc, "granito", "suelo", "techo");
  M(CASCO).forEach((p, i, l) => { const q = l[(i + 1) % l.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); o.caja("granito", p, q, 0, L, -.3, 0, yc, yc + .5); if (i) o.cara("cristal", p, q, yc + .5, yc + 1.1, [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]); });
  for (const k of ["A", "B"]) {
    const pol = M(ATICO[k]);
    pol.forEach((p, i) => {
      const q = pol[(i + 1) % pol.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const ext = !(Math.abs(p[0] - m([692, 0])[0]) < .1 && Math.abs(q[0] - p[0]) < .1), h = [];
      if (ext && L > 3.4 && !(k === "B" && i === 1)) { const n = Math.floor(L / 3.6), paso = L / n; for (let j = 0; j < n; j++) h.push([j * paso + (paso - 1.9) / 2, j * paso + (paso + 1.9) / 2]); }
      o.muro(p, q, yc, yc + 2.9, h, { mat: "zinc", dintel: .1, alto: 2.2, reja: false, semilla: 400 + i });
    });
    o.prisma(desplaza(pol, .12), yc + 2.9, yc + 3.15, "zinc", "zinc", "techo");
  }
  const ch = m([470, 372]); o.prisma([[0, 0], [1.3, 0], [1.3, 1.1], [0, 1.1]].map(([a, b]) => [ch[0] + a, ch[1] + b]), yc, yc + 5, "zinc");
  o.prisma(M(NUCLEO.map(([x, y]) => [x === 562 ? 600 : x, y])), yc, yc + 2.4, "zinc");
  return o.mallas(mats);
}

// Un volumen por vivienda, para pintarlo según su estado y poder tocarlo
export function viviendas() {
  const l = [];
  for (let f = 1; f <= PLANTAS; f++) for (const [letra, pol] of Object.entries(plantaDe(f))) {
    const p = pol.map(m), o = new Obra(), y0 = nivel(f) - .1, y1 = f === 7 ? nivel(7) + 3.2 : nivel(f + 1) - .32;
    o.prisma(desplaza(p, .1), y0, y1, "v", "v", "v");
    const geo = o.mallas({ v: null }).children[0].geometry;
    l.push({ id: f + letra, planta: f, letra, geo, base: nivel(f), marca: MARCAS[letra](f) });
  }
  return l;
}
// Punto de fachada donde se coloca la etiqueta y desde donde se mira afuera (terraza)
const MARCAS = {
  A: (f) => ({ ojo: m(f === 7 ? [400, 250] : [150, 790]), hacia: [-.83, .56] }),
  B: (f) => ({ ojo: m(f === 7 ? [1010, 420] : [820, 112]), hacia: f === 7 ? [.94, .33] : [.12, .99] }),
  C: () => ({ ojo: m([700, 105]), hacia: [-.12, .99] }),
};
