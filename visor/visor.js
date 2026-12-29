// Visor 3D: escena, entorno, estado de los pisos y manejo. Los datos salen de contenido/edificios.json.
import * as T from "./lib/three-visor.min.js";
import { Obra, construye, viviendas, materiales, SITIO } from "./edificio.js";
import { cargaEstados, CADA } from "./reservas.js";

const $ = (s) => document.querySelector(s);
const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
const movil = matchMedia("(max-width: 820px)");
const NOMBRE = { libre: "Libre", reservado: "Reservado", vendido: "Vendido", ocupado: "No disponible" };
const COLOR = { libre: 0x12b872, reservado: 0xf2a51f, vendido: 0x7d8f9b, ocupado: 0x7d8f9b };
const nombre = (u) => `${u.planta}º ${u.letra}`;
const crea = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e; };

const pisos = new Map(viviendas().map((u) => [u.id, u]));
let elegido = null, sobre = null, tresD = null;

/* ---------- Panel ---------- */
function montaPanel() {
  const caja = $("#pisos"), pon = (e, f, c, mf, mc) => { e.style.cssText += `grid-row:${f};grid-column:${c};--mf:${mf};--mc:${mc}`; caja.append(e); };
  for (let f = 7; f >= 1; f--) {
    const s = crea("span", { textContent: f + "º" }); s.setAttribute("aria-hidden", "true"); pon(s, 8 - f, 1, 1, f + 1);
    for (const [i, l] of ["A", "B", "C"].entries()) {
      const u = pisos.get(f + l); if (!u) continue;
      u.boton = crea("button", { className: "piso", type: "button", textContent: l });
      u.boton.onclick = () => elige(u.id, true);
      u.boton.onmouseenter = () => resalta(u.id); u.boton.onmouseleave = () => resalta(null);
      pon(u.boton, 8 - f, i + 2, i + 2, f + 1);
    }
  }
}
// En el móvil las columnas son plantas: el CSS usa --mf / --mc
const estiloMovil = document.head.appendChild(crea("style", { textContent: "@media (max-width:820px){.pisos>*{grid-row:var(--mf)!important;grid-column:var(--mc)!important}}" }));

function pintaEstados(datos, primera) {
  for (const u of pisos.values()) {
    const d = datos.pisos[u.id] || { estado: "ocupado" };
    Object.assign(u, d);
    u.boton.dataset.e = u.estado; u.boton.setAttribute("aria-label", `${nombre(u)}, ${NOMBRE[u.estado]}`);
    u.boton.setAttribute("aria-pressed", String(u.id === elegido));
  }
  const n = (e) => [...pisos.values()].filter((u) => u.estado === e).length, libres = n("libre");
  $("#resumen").textContent = libres === 0 ? "No quedan pisos libres" : libres === 1 ? "Queda 1 piso libre" : `Quedan ${libres} pisos libres`;
  $("#leyenda").replaceChildren(...Object.keys(NOMBRE).filter(n).map((e) => {
    const i = crea("i"); i.style.setProperty("--c", e === "libre" ? "var(--libre)" : e === "reservado" ? "var(--reservado)" : "#c3ced6");
    return crea("li", {}, i, `${NOMBRE[e]}: ${n(e)}`);
  }));
  $("#horaDato").textContent = `Comprobado a las ${new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}. Se actualiza solo.`;
  tresD?.pinta();
  if (elegido) ficha(pisos.get(elegido));
  else if (primera && libres === 1 && !movil.matches) ficha([...pisos.values()].find((u) => u.estado === "libre"));
}

function ficha(u) {
  const f = $("#ficha"), est = crea("span", { className: "estado", textContent: NOMBRE[u.estado] }); est.dataset.e = u.estado;
  const partes = [crea("header", {}, crea("h3", { textContent: `Vivienda ${nombre(u)}` }), est)];
  if (u.datos) partes.push(crea("ul", {}, ...u.datos.map((t) => crea("li", { textContent: t }))));
  else if (u.estado === "libre") partes.push(crea("p", { textContent: "Pídenos el plano y las superficies de esta vivienda." }));
  const acc = crea("div", { className: "acc" });
  if (u.estado !== "vendido" && u.estado !== "ocupado") {
    acc.append(crea("a", { className: "b fuerte", href: "../../?interes=" + encodeURIComponent("Edificio Góngora · Pontevedra") + "#contacto", textContent: "Pedir información" }));
    if (u.plano) acc.append(crea("a", { className: "b", href: u.plano, target: "_blank", rel: "noopener", textContent: "Ver plano" }));
  }
  if (tresD) acc.append(crea("button", { className: "b", type: "button", textContent: "Mirar desde su terraza", onclick: () => { elige(u.id); tresD.asomate(u); } }));
  partes.push(acc);
  const firma = u.id + u.estado; if (f.dataset.firma === firma) return;
  f.dataset.firma = firma; f.replaceChildren(...partes); f.hidden = false;
}

function elige(id, mueve) {
  elegido = id;
  for (const u of pisos.values()) u.boton.setAttribute("aria-pressed", String(u.id === id));
  if (id) ficha(pisos.get(id)); else { $("#ficha").hidden = true; delete $("#ficha").dataset.firma; }
  tresD?.pinta(); if (id && mueve) tresD?.enfoca(pisos.get(id));
}
function resalta(id) { if (sobre !== id) { sobre = id; tresD?.pinta(); } }

/* ---------- Entorno ---------- */
const ANCHO = { trunk: 13, primary: 12, secondary: 10, residential: 7, service: 4.5, unknown: 4 };
function dentro(p, pol) { let d = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) if ((pol[i][1] > p[1]) !== (pol[j][1] > p[1]) && p[0] < (pol[j][0] - pol[i][0]) * (p[1] - pol[i][1]) / (pol[j][1] - pol[i][1]) + pol[i][0]) d = !d; return d; }
function distSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
const aMundo = ([x, y]) => { const c = Math.cos(SITIO.giro), s = Math.sin(SITIO.giro); return [SITIO.x + x * c - y * s, SITIO.n + x * s + y * c]; };

function entorno(datos, solar) {
  const g = new T.Group(), o = new Obra();
  const cinta = (k, pts, w, y) => pts.forEach((p, i) => {
    o.tapa(k, [...Array(12)].map((_, j) => [p[0] + w / 2 * Math.cos(j * Math.PI / 6), p[1] + w / 2 * Math.sin(j * Math.PI / 6)]), y);
    const q = pts[i + 1]; if (!q) return; const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [-(q[1] - p[1]) / L * w / 2, (q[0] - p[0]) / L * w / 2];
    o.tapa(k, [[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]], y);
  });
  const rodadas = datos.calles.filter((c) => !c.peat), segs = rodadas.flatMap((c) => c.p.slice(1).map((q, i) => ({ a: c.p[i], b: q, w: ANCHO[c.c] || 6, n: c.n })));
  for (const c of datos.calles) if (c.peat) cinta("peatonal", c.p, c.n === "Rúa das Barreiriñas" ? 8 : 3, .04);
  for (const c of rodadas) { const w = ANCHO[c.c] || 6; cinta("bordillo", c.p, w + 7, .08); cinta("asfalto", c.p, w, .14); }
  // Línea discontinua del centro en las avenidas
  for (const s of segs) if (s.w >= 10) { const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), u = [(s.b[0] - s.a[0]) / L, (s.b[1] - s.a[1]) / L]; for (let t = 1; t < L - 2; t += 5) cinta2(o, s.a, u, t, t + 2, .07); }
  // Paso de peatones de la infografía, frente al edificio
  const av = segs.filter((s) => s.n === "Avenida de Eduardo Pondal").sort((a, b) => distSeg([0, -34], a.a, a.b) - distSeg([0, -34], b.a, b.b))[0];
  if (av) { const L = Math.hypot(av.b[0] - av.a[0], av.b[1] - av.a[1]), u = [(av.b[0] - av.a[0]) / L, (av.b[1] - av.a[1]) / L], t = (0 - av.a[0]) * u[0] + (-34 - av.a[1]) * u[1], c = [av.a[0] + u[0] * t, av.a[1] + u[1] * t]; for (let i = -4; i <= 4; i++) cinta2(o, [c[0] - u[1] * i * 1.1, c[1] + u[0] * i * 1.1], u, -2, 2, .28); }

  for (const e of datos.edificios) {
    o.tapa("huella", e.p, .1, true, e.a || []);
  }
  const mapa = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
    x.fillStyle = "#eef0ef"; x.fillRect(0, 0, 128, 128); x.fillStyle = "#9fb0bb"; x.fillRect(38, 34, 52, 60); x.fillStyle = "#c4cfd6"; x.fillRect(38, 34, 25, 60); x.fillStyle = "#dfe2e1"; x.fillRect(0, 122, 128, 6);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 3.3, 1 / 3.1); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const s = (c, extra) => new T.MeshStandardMaterial({ color: c, roughness: .95, ...extra });
  const mv = { vecino: s(0xffffff, { map: mapa }), azotea: s(0xd6dadb) };
  g.userData.bloques = datos.edificios.map((e) => {
    const b = new Obra(); b.lados("vecino", e.p, 0, e.h); (e.a || []).forEach((h) => b.lados("vecino", [...h].reverse(), 0, e.h)); b.tapa("azotea", e.p, e.h, true, e.a || []);
    const malla = b.mallas(mv), xs = e.p.map((q) => q[0]), ys = e.p.map((q) => q[1]); g.add(malla);
    return { malla, pol: e.p, h: e.h, caja: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  });
  g.add(o.mallas({ huella: s(0xc4cdd2), asfalto: s(0x6b737a), bordillo: s(0xd3cfc6), peatonal: s(0xddd2bf), pintura: s(0xf6f6f2) }));
  const suelo = new T.Mesh(new T.PlaneGeometry(1600, 1600), s(0xcfd6cd)); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; g.add(suelo);

  // Árboles en las aceras (posición orientativa)
  const sitios = [], ocupa = [...datos.edificios.map((e) => e.p), solar];
  const cabe = (p, lado) => !ocupa.some((q) => dentro(p, q) || q.some((a, i) => distSeg(p, a, q[(i + 1) % q.length]) < 2.6)) && !segs.some((x) => distSeg(p, x.a, x.b) < x.w / 2 + 1) && !sitios.some((x) => Math.hypot(x[0] - p[0], x[1] - p[1]) < 7);
  for (const c of datos.calles) {
    const w = c.peat ? (c.n === "Rúa das Barreiriñas" ? 11 : 0) : (ANCHO[c.c] >= 7 ? ANCHO[c.c] + 4 : 0); if (!w) continue;
    c.p.slice(1).forEach((q, i) => { const p = c.p[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let t = 4; t < L; t += 9.5) for (const l of [-1, 1]) { const x = [p[0] + (q[0] - p[0]) * t / L - l * (q[1] - p[1]) / L * w / 2, p[1] + (q[1] - p[1]) * t / L + l * (q[0] - p[0]) / L * w / 2]; if (cabe(x)) sitios.push(x); } });
  }
  const copa = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), s(0xffffff, { flatShading: true }), sitios.length * 3), tronco = new T.InstancedMesh(new T.CylinderGeometry(.11, .16, 2.6, 6), s(0x7a6450), sitios.length), d = new T.Object3D(), col = new T.Color();
  sitios.forEach(([x, n], i) => {
    const r = (k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); }, e = .8 + r(1) * .4;
    d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.position.set(x, 1.3, -n); d.updateMatrix(); tronco.setMatrixAt(i, d.matrix);
    for (let k = 0; k < 3; k++) { d.position.set(x + (r(k + 2) - .5) * 1.5, 3.1 + k * .75 * e, -n + (r(k + 6) - .5) * 1.5); d.rotation.set(r(k) * 3, r(k + 9) * 3, 0); d.scale.setScalar((1.5 - k * .2) * e); d.updateMatrix(); copa.setMatrixAt(i * 3 + k, d.matrix); copa.setColorAt(i * 3 + k, col.setHSL(.27 + r(4) * .05, .3, .36 + r(k + 12) * .1)); }
  });
  copa.castShadow = tronco.castShadow = true; g.add(copa, tronco);

  // Nombres de calles pintados en el suelo
  for (const [n, x, y, giro, t] of [["Avenida de Eduardo Pondal", -9.5, -16, -66, 26], ["Rúa das Barreiriñas", 31, 6.5, -14.7, 21], ["Rúa Poza dos Canos", -12, 55, 59, 21], ["Rúa Teixoeira", 40, 70, -14, 15]]) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 96; const k = c.getContext("2d"); k.font = '500 66px "Space Grotesk", sans-serif'; k.textAlign = "center"; k.textBaseline = "middle"; k.fillStyle = n.includes("Barre") ? "#003656" : "#fff"; k.fillText(n, 512, 50);
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    const r = new T.Mesh(new T.PlaneGeometry(t, t * 96 / 1024), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); r.rotation.set(-Math.PI / 2, 0, giro * Math.PI / 180); r.position.set(x, .2, -y); g.add(r);
  }
  return g;
}
function cinta2(o, a, u, t0, t1, w) { const n = [-u[1] * w, u[0] * w], p = (t, k) => [a[0] + u[0] * t + n[0] * k, a[1] + u[1] * t + n[1] * k]; o.tapa("pintura", [p(t0, 1), p(t1, 1), p(t1, -1), p(t0, -1)], .17); }

/* ---------- Sol en Pontevedra ---------- */
function sol(hora, verano) {
  const dia = verano ? 172 : 355, r = Math.PI / 180, lat = 42.4255 * r, B = 2 * Math.PI * (dia - 81) / 364;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), solar = hora - (verano ? 2 : 1) - 8.6368 / 15 + eot / 60;
  const H = (solar - 12) * 15 * r, dec = -23.44 * Math.cos(2 * Math.PI * (dia + 10) / 365) * r;
  const este = -Math.cos(dec) * Math.sin(H), norte = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(H) * Math.sin(lat), alto = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H);
  return new T.Vector3(este, alto, -norte);
}

/* ---------- Escena ---------- */
function arranca3D(datosEntorno) {
  const ren = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  ren.setPixelRatio(Math.min(devicePixelRatio, movil.matches ? 1.75 : 2));
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.shadowMap.autoUpdate = false;
  ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.2;
  const lienzo = ren.domElement; lienzo.setAttribute("role", "img"); lienzo.setAttribute("aria-label", "Edificio Góngora en 3D con su entorno. Usa la lista de viviendas para elegir un piso con el teclado.");
  $("#lienzo").append(lienzo);

  const esc = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .3, 1500);
  esc.fog = new T.Fog(0xdfeaf2, 170, 520);
  const cielo = new T.Mesh(new T.SphereGeometry(900, 24, 12), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() } }, vertexShader: "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 v;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,.55,v.y)),1.);\n#include <colorspace_fragment>\n}" }));
  esc.add(cielo);
  const luz = new T.DirectionalLight(0xffffff, 3); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); luz.shadow.bias = -.0004; luz.shadow.normalBias = .06;
  Object.assign(luz.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 420 });
  const amb = new T.HemisphereLight(0xdcebf7, 0xb8ad9c, 1.4); esc.add(luz, luz.target, amb);

  const mats = materiales(), casa = new T.Group(); casa.add(construye(mats)); casa.position.set(SITIO.x, 0, -SITIO.n); casa.rotation.y = SITIO.giro; esc.add(casa); casa.updateMatrixWorld(true);
  const planta = [[0, 0], [29.7, 0], [30, 1.1], [23.7, 19.6], [13, 20.9], [-.2, 1.4]].map(aMundo);
  const barrio = entorno(datosEntorno, planta), bloques = barrio.userData.bloques; esc.add(barrio);
  const C = new T.Vector3(...((p) => [p[0], 11, -p[1]])(aMundo([15, 9]))); luz.target.position.copy(C);

  for (const u of pisos.values()) {
    u.malla = new T.Mesh(u.geo, new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); u.malla.userData.id = u.id;
    u.borde = new T.LineSegments(new T.EdgesGeometry(u.geo, 20), new T.LineBasicMaterial({ transparent: true })); casa.add(u.malla, u.borde);
    const [x, n] = aMundo(u.marca.ojo), h = u.marca.hacia, c = Math.cos(SITIO.giro), s = Math.sin(SITIO.giro);
    u.punto = new T.Vector3(x, u.base + 1.6, -n); u.fuera = new T.Vector3(h[0] * c - h[1] * s, 0, -(h[0] * s + h[1] * c)).normalize();
    u.etiqueta = crea("button", { className: "marca", type: "button", textContent: nombre(u) + " libre", hidden: true, onclick: () => elige(u.id, true) }); u.etiqueta.tabIndex = -1; document.body.insertBefore(u.etiqueta, $(".cab"));
  }

  const ctl = new T.OrbitControls(cam, lienzo); Object.assign(ctl, { enableDamping: true, dampingFactor: .07, minDistance: 30, maxDistance: 190, maxPolarAngle: Math.PI / 2 - .03, enablePan: false, autoRotate: !calma, autoRotateSpeed: .55, rotateSpeed: .7 }); ctl.target.copy(C);

  let vuelo = null, asomado = null, sucio = true, pintadas = 0;
  const pide = () => { sucio = true; };
  const lejos = () => movil.matches ? Math.min(3.2, Math.max(1.6, innerHeight / Math.max(120, $(".panel").getBoundingClientRect().top - 112) * .8)) : cam.aspect < 1.2 ? 1.3 : 1;
  function vuela(pos, mira, fin) {
    ctl.autoRotate = false; ctl.enabled = false; const p0 = cam.position.clone(), t0 = ctl.target.clone(), dur = calma ? 1 : 1300, ini = performance.now();
    vuelo = (t) => { const k = Math.min(1, (t - ini) / dur), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; cam.position.lerpVectors(p0, pos, e); ctl.target.lerpVectors(t0, mira, e); if (k === 1) { vuelo = null; ctl.enabled = true; fin?.(); } };
  }
  const orbita = (az, el, d) => new T.Vector3(C.x + Math.sin(az) * Math.cos(el) * d, C.y + Math.sin(el) * d, C.z - Math.cos(az) * Math.cos(el) * d);
  const G = Math.PI / 180, VISTAS = { esquina: [-34, 11, 68], avenida: [-112, 12, 66], peatonal: [28, 17, 66], arriba: [-50, 62, 82] }; // acimut desde el norte
  const libera = () => { if (!asomado) return; asomado = null; cam.fov = 38; cam.updateProjectionMatrix(); Object.assign(ctl, { minDistance: 30, maxDistance: 190, maxPolarAngle: Math.PI / 2 - .03, minPolarAngle: 0, rotateSpeed: .7, enableZoom: true }); $("#volver").hidden = true; pinta(); };
  function vista(n) { libera(); const [a, e, d] = VISTAS[n]; vuela(orbita(a * G, e * G, d * lejos()), C.clone()); }
  function enfoca(u) { libera(); const az = Math.atan2(u.fuera.x, -u.fuera.z), alto = 10 + u.planta * 1.2; vuela(orbita(az, alto * G, 58 * lejos()), C.clone()); }
  // Dentro de la terraza: la cámara gira sobre sí misma y mira a la calle
  function asomate(u) {
    libera(); const ojo = u.punto.clone().addScaledVector(u.fuera, .35), mira = ojo.clone().addScaledVector(u.fuera, .5);
    vuela(ojo, mira, () => { }); asomado = u; Object.assign(ctl, { minDistance: 0, maxDistance: 1, enableZoom: false, minPolarAngle: 1.1, maxPolarAngle: 2, rotateSpeed: -.35 });
    cam.fov = cam.aspect < 1 ? 74 : 60; cam.updateProjectionMatrix(); $("#volver").hidden = false; pinta();
  }
  $("#volver").onclick = () => enfoca(asomado || pisos.get("4B"));
  document.querySelectorAll("[data-vista]").forEach((b) => (b.onclick = () => vista(b.dataset.vista)));

  function pinta() {
    for (const u of pisos.values()) {
      const act = u.id === elegido || u.id === sobre, m = u.malla.material, l = u.borde.material, disp = u.estado === "libre" || u.estado === "reservado";
      m.color.set(disp ? COLOR[u.estado] : 0x2b6f9e); m.opacity = asomado ? 0 : u.estado === "libre" ? (act ? .62 : .46) : u.estado === "reservado" ? (act ? .55 : .36) : act ? .38 : 0;
      l.color.set(disp ? COLOR[u.estado] : 0x003656); u.borde.visible = !asomado && (disp || act); u.malla.renderOrder = 2; u.etiqueta.hidden = u.estado !== "libre" || !!asomado;
    }
    pide();
  }

  // Sol, cielo y luces encendidas al anochecer
  const pmrem = new T.PMREMGenerator(ren), escCielo = new T.Scene(), cieloEnv = new T.Mesh(cielo.geometry, cielo.material); escCielo.add(cieloEnv); let env = null, epoca = "verano";
  function ponSol() {
    const h = +$("#hora").value, v = sol(h, epoca === "verano"), dia = Math.max(0, Math.min(1, (v.y + .08) / .3)), bajo = 1 - Math.max(0, Math.min(1, v.y / .45));
    $("#horaTxt").textContent = `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, "0")}`;
    luz.position.copy(C).addScaledVector(v.clone().setY(Math.max(v.y, .04)).normalize(), 200); luz.intensity = v.y > 0 ? 3.1 * Math.min(1, v.y / .12) : 0; luz.color.set(0xfff6e8).lerp(new T.Color(0xffb066), bajo * .75);
    amb.intensity = .35 + .4 * dia; amb.color.set(0x7f9cc4).lerp(new T.Color(0xdcebf7), dia);
    cielo.material.uniforms.a.value.set(0x12283f).lerp(new T.Color(0x5e9fd0), dia); cielo.material.uniforms.b.value.set(0x44546b).lerp(new T.Color(0xe3edf3), dia).lerp(new T.Color(0xf2c49a), dia * bajo * .45);
    esc.fog.color.copy(cielo.material.uniforms.b.value);
    const noche = 1 - dia; mats.cortina.emissiveIntensity = noche * 1.1; mats.tienda.emissiveIntensity = .12 + noche * 1.1;
    env?.dispose(); env = pmrem.fromScene(escCielo, 0, 1, 1000); esc.environment = env.texture; esc.environmentIntensity = .22 + .13 * dia;
    ren.shadowMap.needsUpdate = true; pide();
  }
  $("#hora").oninput = ponSol;
  document.querySelectorAll("[data-epoca]").forEach((b) => (b.onclick = () => { epoca = b.dataset.epoca; document.querySelectorAll("[data-epoca]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); ponSol(); }));

  function mide() {
    const w = innerWidth, h = innerHeight, p = $(".panel").getBoundingClientRect(); ren.setSize(w, h, false); cam.aspect = w / h;
    // El edificio se centra en el hueco que deja el panel
    if (movil.matches && p.top > 0) cam.setViewOffset(w, h, 0, (h - p.top) / 2 - 56, w, h); else cam.setViewOffset(w, h, (w - p.left) / 2, 0, w, h);
    cam.updateProjectionMatrix(); pide();
  }
  new ResizeObserver(mide).observe($(".panel")); addEventListener("resize", mide); mide();

  // Tocar un piso (sin confundirlo con girar la vista)
  const rayo = new T.Raycaster(), raton = new T.Vector2(); let baja = null;
  const que = (e) => { raton.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); rayo.setFromCamera(raton, cam); return rayo.intersectObjects([...pisos.values()].map((u) => u.malla), false)[0]?.object.userData.id || null; };
  lienzo.addEventListener("pointerdown", (e) => { baja = [e.clientX, e.clientY]; ctl.autoRotate = false; lienzo.classList.add("agarrando"); });
  addEventListener("pointerup", (e) => { lienzo.classList.remove("agarrando"); if (baja && !asomado && e.target === lienzo && Math.hypot(e.clientX - baja[0], e.clientY - baja[1]) < 7) elige(que(e)); baja = null; });
  lienzo.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !baja && !asomado && !vuelo) { const id = que(e); resalta(id); lienzo.classList.toggle("sobre", !!id); } });
  lienzo.addEventListener("pointerleave", () => resalta(null));
  lienzo.addEventListener("wheel", () => { ctl.autoRotate = false; }, { passive: true });
  ctl.addEventListener("change", pide);

  // Los edificios que se ponen delante se apartan: queda su huella en el suelo
  const miras = [[2, 3], [15, 10], [27, 3], [18, 20]].map(aMundo);
  function despeja() {
    const cx = cam.position.x, cn = -cam.position.z, cy = cam.position.y;
    for (const b of bloques) {
      let tapa = false; const [x0, y0, x1, y1] = b.caja;
      if (!asomado) for (const [mx, mn] of miras) for (let i = 0; i < 40 && !tapa; i++) { const t = i / 40, x = cx + (mx - cx) * t, n = cn + (mn - cn) * t; if (x >= x0 && x <= x1 && n >= y0 && n <= y1 && cy + (4 - cy) * t < b.h + 1 && dentro([x, n], b.pol)) tapa = true; }
      b.malla.visible = !tapa;
    }
  }
  const v = new T.Vector3();
  function cuadro(t) {
    if (vuelo) { vuelo(t); pide(); }
    if (vuelo) cam.lookAt(ctl.target); else ctl.update();
    if (sucio) {
      sucio = false;
      if (ren.shadowMap.needsUpdate) { bloques.forEach((b) => { b.malla.visible = true; }); ren.render(esc, cam); }
      despeja(); ren.render(esc, cam); pintadas++;
      for (const u of pisos.values()) if (!u.etiqueta.hidden) {
        v.copy(u.punto).addScaledVector(u.fuera, 1.2); v.y += 2.4; const cara = cam.position.clone().sub(v).dot(u.fuera) > 0; v.project(cam);
        u.etiqueta.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-150%)`; u.etiqueta.style.opacity = cara ? 1 : .55;
      }
    }
  }
  const [a, e, d] = VISTAS.esquina; cam.position.copy(orbita((a + (calma ? 0 : -16)) * G, e * G, d * lejos())); ctl.update();
  ponSol(); ren.setAnimationLoop(cuadro);
  lienzo.addEventListener("webglcontextlost", (x) => x.preventDefault());
  return { pinta, enfoca, asomate, vista, get pintadas() { return pintadas; } };
}

/* ---------- Arranque ---------- */
async function refresca(primera) {
  try { pintaEstados(await cargaEstados(), primera); }
  catch { $("#horaDato").textContent = "No se ha podido comprobar la disponibilidad. Llámanos al 986 851 480."; if (primera) $("#resumen").textContent = "Disponibilidad no accesible"; }
}
montaPanel();
await refresca(true);
try {
  const d = window.VISOR_ENTORNO || await (await fetch("entorno.json")).json();
  tresD = arranca3D(d); $("#aviso").remove(); tresD.pinta(); if (!$("#ficha").hidden) { const u = [...pisos.values()].find((x) => x.estado === "libre"); delete $("#ficha").dataset.firma; if (u) ficha(u); }
} catch (e) { console.error(e); $("#aviso").textContent = "Este navegador no puede mostrar el 3D, pero la lista de pisos sí funciona."; }
setInterval(() => { if (!document.hidden) refresca(); }, CADA);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresca(); });
window.visor = tresD;
