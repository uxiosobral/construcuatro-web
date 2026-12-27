/* Construcuatro — interacciones */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches && !reduced;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  // Los colores de los dibujos salen de las variables de styles.css
  const token = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();

  // Seeded PRNG
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  function fitCanvas(c) {
    const r = c.getBoundingClientRect();
    c.width = Math.max(1, Math.round(r.width * DPR));
    c.height = Math.max(1, Math.round(r.height * DPR));
    const ctx = c.getContext("2d");
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return { ctx, w: r.width, h: r.height };
  }

  /* ---------------- Loader ---------------- */
  document.body.classList.add("is-loading");
  const loader = $("#loader");
  let ready = false;
  const start = () => {
    if (ready) return; ready = true;
    loader.classList.add("is-done");
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-ready");
    setTimeout(() => loader.remove(), 1100);
  };
  // Se quita en cuanto están las letras; si tardan, no espera más de medio segundo
  if (document.fonts) document.fonts.ready.then(start, start); else start();
  setTimeout(start, 500);

  /* ---------------- Cursor + magnetic ---------------- */
  if (fine) {
    const cur = $(".cursor");
    let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    addEventListener("mousemove", (e) => { tx = e.clientX; ty = e.clientY; });
    (function loop() {
      cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
      cur.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mouseover", (e) => {
      cur.classList.toggle("is-hover", !!e.target.closest("a, button, label, input, select, textarea, .card"));
    });
    $$(".magnetic").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
      });
      el.addEventListener("mouseleave", () => (el.style.transform = ""));
    });
    $$(".tilt").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", px * 100 + "%");
        el.style.setProperty("--my", py * 100 + "%");
        el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 5}deg) rotateY(${(px - 0.5) * 6}deg)`;
      });
      el.addEventListener("mouseleave", () => (el.style.transform = ""));
    });
  }

  /* ---------------- Nav ---------------- */
  const nav = $("#nav");
  let lastY = 0;
  addEventListener("scroll", () => {
    const y = scrollY;
    nav.classList.toggle("is-scrolled", y > 40);
    nav.classList.toggle("is-hidden", y > 400 && y > lastY && !$("#navLinks").classList.contains("is-open"));
    lastY = y;
  }, { passive: true });

  const burger = $("#burger");
  const links = $("#navLinks");
  const setMenu = (open) => {
    links.classList.toggle("is-open", open);
    document.body.classList.toggle("is-menu", open);
    $$("main, .footer").forEach((el) => (el.inert = open));   // el foco no sale del menú abierto
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  };
  burger.addEventListener("click", () => setMenu(!links.classList.contains("is-open")));
  $$("a", links).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  $(".nav__logo").addEventListener("click", () => setMenu(false));
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && links.classList.contains("is-open")) { setMenu(false); burger.focus(); }
  });
  matchMedia("(min-width: 861px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

  const navObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        $$("a", links).forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id));
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("section[id]:not(#gate)").forEach((s) => navObs.observe(s));

  /* ---------------- HUD clock ---------------- */
  const hud = $("#hudTime");
  const clock = () => { hud.textContent = new Date().toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid" }); };
  clock(); setInterval(clock, 1000);
  $("#year").textContent = new Date().getFullYear();

  /* ---------------- Hero: ciudad en construcción (wireframe) ---------------- */
  (function city() {
    const c = $("#city");
    let ctx, W, H;
    const rand = rng(1991);
    const FH = 0.3;                       // altura de planta
    let LINE, ACC, WARM, BGF, ROOF, ROOF2, INK;
    const colors = () => {
      [LINE, ACC, WARM, BGF, ROOF, ROOF2] = ["line", "accent", "warm", "wall", "roof", "roof2"].map((n) => token(c, "--city-" + n));
      INK = +token(c, "--city-ink") || 1;
    };
    colors();
    addEventListener("tema", () => { colors(); if (reduced) requestAnimationFrame(frame); });
    const items = [], blocks = [];
    const BC = [-4.5, -1.5, 1.5, 4.5], BS = 2.4;
    let id = 1;

    for (const bx of BC) for (const bz of BC) {
      blocks.push([bx - BS / 2, bz - BS / 2, bx + BS / 2, bz + BS / 2]);
      const d = Math.hypot(bx, bz);
      const delay = d * 0.1 + rand() * 0.3;
      if (bx === 1.5 && bz === -1.5) {
        const site = { type: "site", x0: bx - 1.0, z0: bz - 0.55, x1: bx + 0.6, z1: bz + 0.95, delay, id: id++ };
        items.push(site);
        items.push({ type: "crane", x: bx + 0.95, z: bz - 0.85, site, delay: delay + 0.2, id: id++ });
        continue;
      }
      const central = d < 3.5, front = bx + bz < 0;   // manzanas delanteras más bajas para ver la obra
      if (!central && rand() < 0.55) {
        for (const [qx, qz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          if (rand() < 0.15) continue;
          const cx = bx + qx * 0.58, cz = bz + qz * 0.58;
          const w = 0.62 + rand() * 0.25, dd = 0.62 + rand() * 0.25;
          items.push({ type: "house", x0: cx - w / 2, z0: cz - dd / 2, x1: cx + w / 2, z1: cz + dd / 2,
            floors: 2 + (rand() < 0.3 ? 1 : 0), ridgeX: w >= dd, delay: delay + rand() * 0.3, id: id++ });
        }
      } else if (rand() < 0.5) {
        const floors = central && !front ? 6 + Math.floor(rand() * 5) : 3 + Math.floor(rand() * 3);
        items.push({ type: "apt", x0: bx - 1.0, z0: bz - 0.9, x1: bx + 1.0, z1: bz + 0.9, floors, delay, id: id++, balc: rand() < 0.75, central });
      } else {
        for (const s of [-1, 1]) {
          const floors = central && !front ? 5 + Math.floor(rand() * 6) : 3 + Math.floor(rand() * 3);
          const cz = bz + s * 0.58;
          items.push({ type: "apt", x0: bx - 0.95, z0: cz - 0.42, x1: bx + 0.95, z1: cz + 0.42, floors, delay: delay + rand() * 0.2, id: id++, balc: rand() < 0.65, central });
        }
      }
    }
    items.filter((b) => b.type === "apt" && b.central).sort((a, b) => b.floors - a.floors).slice(0, 2).forEach((b) => (b.hot = true));

    // Árboles en las aceras
    const ST = [-3, 0, 3];
    for (const s of ST) for (let u = -5.6; u <= 5.6; u += 0.7) {
      if (ST.some((v) => Math.abs(u - v) < 0.45)) continue;
      for (const side of [-0.22, 0.22]) {
        if (rand() < 0.5) items.push({ type: "tree", x: s + side, z: u, delay: 1.4 + rand(), id: id++ });
        if (rand() < 0.5) items.push({ type: "tree", x: u, z: s + side, delay: 1.4 + rand(), id: id++ });
      }
    }
    items.forEach((b) => {
      if (b.x0 !== undefined) { b.cx = (b.x0 + b.x1) / 2; b.cz = (b.z0 + b.z1) / 2; }
      else { b.cx = b.x; b.cz = b.z; }
    });

    let mx = 0, my = 0, tmx = 0, tmy = 0;
    if (!reduced) addEventListener("mousemove", (e) => { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; });
    function resize() { ({ ctx, w: W, h: H } = fitCanvas(c)); }
    resize(); addEventListener("resize", () => { resize(); if (reduced) requestAnimationFrame(frame); });
    let visible = true;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(c);

    const hsh = (a, b, k) => {
      let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(k, 1274126177);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const rgba = (c3, a) => `rgba(${c3},${Math.max(0, Math.min(1, c3 === LINE ? a * INK : a)).toFixed(3)})`;
    const ease = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 4);

    // Curva de brazo de grúa: arranca suave y frena despacio al llegar arriba
    const craneEase = (x) => { x = Math.max(0, Math.min(1, x)); return x < 0.25 ? 3.2 * x * x : 1 - 0.8 * Math.pow((1 - x) / 0.75, 3); };

    let cam;
    const P = (x, y, z) => {
      const X = x * cam.cs - z * cam.sn, Zr = x * cam.sn + z * cam.cs;
      const Y = y * cam.cp + Zr * cam.sp;
      const Z = -y * cam.sp + Zr * cam.cp + cam.dist;
      const f = cam.fov / Z;
      return [cam.cx + X * f, cam.cy - Y * f];
    };
    const mv = (p) => ctx.moveTo(p[0], p[1]);
    const ln = (p) => ctx.lineTo(p[0], p[1]);
    const seg = (a, b) => { mv(a); ln(b); };
    const quad = (pts) => { mv(pts[0]); for (let i = 1; i < pts.length; i++) ln(pts[i]); ctx.closePath(); };
    const fillPoly = (pts, fill) => { ctx.beginPath(); quad(pts); ctx.fillStyle = fill; ctx.fill(); };

    const sides = (b) => [
      { k: 0, o: [b.x0, b.z0], d: [1, 0], L: b.x1 - b.x0, n: [0, -1] },
      { k: 1, o: [b.x1, b.z0], d: [0, 1], L: b.z1 - b.z0, n: [1, 0] },
      { k: 2, o: [b.x1, b.z1], d: [-1, 0], L: b.x1 - b.x0, n: [0, 1] },
      { k: 3, o: [b.x0, b.z1], d: [0, -1], L: b.z1 - b.z0, n: [-1, 0] },
    ];
    const fp = (f, u, y, off = 0) => P(f.o[0] + f.d[0] * u + f.n[0] * off, y, f.o[1] + f.d[1] * u + f.n[1] * off);
    const faceVis = (f) => {
      const mxw = f.o[0] + f.d[0] * f.L / 2, mzw = f.o[1] + f.d[1] * f.L / 2;
      return (cam.wx - mxw) * f.n[0] + (cam.wz - mzw) * f.n[1] > 0;
    };

    // Caja: paredes visibles + cubierta plana opcional
    function shell(b, y0, y1, a, top = true) {
      const F = sides(b).filter(faceVis);
      for (const f of F) fillPoly([fp(f, 0, y0), fp(f, f.L, y0), fp(f, f.L, y1), fp(f, 0, y1)], BGF);
      if (top) fillPoly([P(b.x0, y1, b.z0), P(b.x1, y1, b.z0), P(b.x1, y1, b.z1), P(b.x0, y1, b.z1)], ROOF);
      ctx.beginPath();
      for (const f of F) {
        seg(fp(f, 0, y0), fp(f, 0, y1)); seg(fp(f, f.L, y0), fp(f, f.L, y1)); seg(fp(f, 0, y0), fp(f, f.L, y0));
      }
      if (top) quad([P(b.x0, y1, b.z0), P(b.x1, y1, b.z0), P(b.x1, y1, b.z1), P(b.x0, y1, b.z1)]);
      else for (const f of F) seg(fp(f, 0, y1), fp(f, f.L, y1));
      ctx.strokeStyle = rgba(LINE, 0.55 * a); ctx.stroke();
      return F;
    }

    // Ventanas de una fachada (las encendidas, en cálido)
    function windows(b, f, nf, a, t, shop, bayW = 0.3) {
      const bays = Math.max(2, Math.round(f.L / bayW)), bw = f.L / bays;
      const lit = [];
      ctx.beginPath();
      for (let k = 0; k < nf; k++) {
        const y0 = k * FH;
        if (k === 0 && shop) { quad([fp(f, bw * 0.2, y0 + FH * 0.12), fp(f, f.L - bw * 0.2, y0 + FH * 0.12), fp(f, f.L - bw * 0.2, y0 + FH * 0.78), fp(f, bw * 0.2, y0 + FH * 0.78)]); continue; }
        for (let i = 0; i < bays; i++) {
          const u0 = i * bw + bw * 0.27, u1 = (i + 1) * bw - bw * 0.27, ya = y0 + FH * 0.25, yb = y0 + FH * 0.8;
          const pts = [fp(f, u0, ya), fp(f, u1, ya), fp(f, u1, yb), fp(f, u0, yb)];
          const r = hsh(b.id, k * 37 + i, f.k + 1);
          if (r < 0.13 + 0.05 * Math.sin(t * 0.25 + r * 40)) lit.push(pts); else quad(pts);
        }
      }
      ctx.strokeStyle = rgba(LINE, 0.26 * a); ctx.stroke();
      ctx.fillStyle = rgba(WARM, 0.75 * a);
      for (const pts of lit) { ctx.beginPath(); quad(pts); ctx.fill(); }
    }

    function drawApt(b, t, e, a) {
      const nf = Math.max(1, Math.ceil(b.floors * e)), h = nf * FH;
      const F = shell(b, 0, h, a);
      for (const f of F) {
        windows(b, f, nf, a, t, true);
        ctx.beginPath();
        for (let k = 1; k < nf; k++) seg(fp(f, 0, k * FH), fp(f, f.L, k * FH));
        ctx.strokeStyle = rgba(LINE, 0.14 * a); ctx.stroke();
        if (b.balc && f.k % 2 === 0) {           // balcones corridos en fachadas largas
          const u0 = f.L * 0.08, u1 = f.L * 0.92, o = 0.09;
          ctx.beginPath();
          for (let k = 1; k < nf; k++) {
            const y = k * FH;
            seg(fp(f, u0, y, o), fp(f, u1, y, o)); seg(fp(f, u0, y, 0), fp(f, u0, y, o)); seg(fp(f, u1, y, 0), fp(f, u1, y, o));
            seg(fp(f, u0, y + 0.1, o), fp(f, u1, y + 0.1, o)); seg(fp(f, u0, y, o), fp(f, u0, y + 0.1, o)); seg(fp(f, u1, y, o), fp(f, u1, y + 0.1, o));
          }
          ctx.strokeStyle = rgba(LINE, 0.4 * a); ctx.stroke();
        }
      }
      if (e >= 1) {                               // pretil y casetón de cubierta
        const i = 0.05;
        ctx.beginPath(); quad([P(b.x0 + i, h, b.z0 + i), P(b.x1 - i, h, b.z0 + i), P(b.x1 - i, h, b.z1 - i), P(b.x0 + i, h, b.z1 - i)]);
        ctx.strokeStyle = rgba(LINE, 0.25 * a); ctx.stroke();
        const s = 0.16;
        shell({ x0: b.cx - s, x1: b.cx + s, z0: b.cz - s * 0.7, z1: b.cz + s * 0.7 }, h, h + 0.14, a * 0.8);
      }
      return h;
    }

    function drawHouse(b, t, e, a) {
      if (e <= 0) return;
      const nf = Math.max(1, Math.ceil(b.floors * e)), h = nf * FH;
      const F = shell(b, 0, h, a, false);
      for (const f of F) {
        windows(b, f, nf, a, t, false, 0.28);
        if (f.k === 0) {                           // puerta
          const m = f.L / 2;
          ctx.beginPath(); quad([fp(f, m - 0.06, 0), fp(f, m + 0.06, 0), fp(f, m + 0.06, 0.2), fp(f, m - 0.06, 0.2)]);
          ctx.strokeStyle = rgba(LINE, 0.4 * a); ctx.stroke();
        }
      }
      if (e < 1) return;
      const rh = 0.3 * ease((e - 0.9) * 10 + 1);
      const { x0, x1, z0, z1 } = b, xc = b.cx, zc = b.cz, hr = h + rh;
      let planes, gables;
      if (b.ridgeX) {
        planes = [
          { pts: [[x0, h, z0], [x1, h, z0], [x1, hr, zc], [x0, hr, zc]], n: [0, -1] },
          { pts: [[x1, h, z1], [x0, h, z1], [x0, hr, zc], [x1, hr, zc]], n: [0, 1] },
        ];
        gables = [{ pts: [[x0, h, z1], [x0, h, z0], [x0, hr, zc]], n: [-1, 0], x: x0, z: zc }, { pts: [[x1, h, z0], [x1, h, z1], [x1, hr, zc]], n: [1, 0], x: x1, z: zc }];
      } else {
        planes = [
          { pts: [[x0, h, z1], [x0, h, z0], [xc, hr, z0], [xc, hr, z1]], n: [-1, 0] },
          { pts: [[x1, h, z0], [x1, h, z1], [xc, hr, z1], [xc, hr, z0]], n: [1, 0] },
        ];
        gables = [{ pts: [[x0, h, z0], [x1, h, z0], [xc, hr, z0]], n: [0, -1], x: xc, z: z0 }, { pts: [[x1, h, z1], [x0, h, z1], [xc, hr, z1]], n: [0, 1], x: xc, z: z1 }];
      }
      const toP = (pts) => pts.map((p) => P(p[0], p[1], p[2]));
      for (const g of gables) if ((cam.wx - g.x) * g.n[0] + (cam.wz - g.z) * g.n[1] > 0) {
        const pp = toP(g.pts); fillPoly(pp, BGF); ctx.beginPath(); quad(pp); ctx.strokeStyle = rgba(LINE, 0.5 * a); ctx.stroke();
      }
      for (const pl of planes) {
        const m = pl.pts.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4, s[2] + p[2] / 4], [0, 0, 0]);
        const nx = pl.n[0] * rh, nz = pl.n[1] * rh, ny = 0.4;   // normal aproximada hacia arriba y fuera
        if ((cam.wx - m[0]) * nx + (cam.wy - m[1]) * ny + (cam.wz - m[2]) * nz <= 0) continue;
        const pp = toP(pl.pts); fillPoly(pp, ROOF2);
        ctx.beginPath(); quad(pp);
        for (const s of [0.33, 0.66]) {                    // hiladas de teja
          const A = pl.pts[0], B = pl.pts[1], C = pl.pts[2], D = pl.pts[3];
          const l = (p, q) => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s];
          seg(P(...l(A, D)), P(...l(B, C)));
        }
        ctx.strokeStyle = rgba(LINE, 0.45 * a); ctx.stroke();
      }
    }

    // Obra: estructura de pilares y forjados, planta en curso y andamio
    function drawSite(b, t, e, a) {
      const built = 5, nb = Math.min(built, Math.floor(built * e + 1e-6));
      const { x0, x1, z0, z1 } = b;
      // vallado de obra
      ctx.save(); ctx.setLineDash([3, 4]); ctx.beginPath();
      quad([P(x0 - 0.18, 0, z0 - 0.18), P(x1 + 0.18, 0, z0 - 0.18), P(x1 + 0.18, 0, z1 + 0.18), P(x0 - 0.18, 0, z1 + 0.18)]);
      ctx.strokeStyle = rgba(ACC, 0.35 * a); ctx.stroke(); ctx.restore();
      const NX = 4, NZ = 4, cols = [];
      for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) cols.push([x0 + (x1 - x0) * i / (NX - 1), z0 + (z1 - z0) * j / (NZ - 1)]);
      const slab = (y) => [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)];
      ctx.beginPath(); quad(slab(0)); ctx.strokeStyle = rgba(ACC, 0.45 * a); ctx.stroke();
      for (let k = 1; k <= nb; k++) {
        const y = k * FH, pts = slab(y);
        ctx.beginPath(); quad(pts); ctx.fillStyle = rgba(ACC, 0.06 * a); ctx.fill();
        ctx.beginPath(); quad(pts);
        for (let i = 1; i < NX - 1; i++) { const x = x0 + (x1 - x0) * i / (NX - 1); seg(P(x, y, z0), P(x, y, z1)); }
        for (let j = 1; j < NZ - 1; j++) { const z = z0 + (z1 - z0) * j / (NZ - 1); seg(P(x0, y, z), P(x1, y, z)); }
        ctx.strokeStyle = rgba(ACC, 0.55 * a); ctx.stroke();
      }
      ctx.beginPath();
      for (const [x, z] of cols) seg(P(x, 0, z), P(x, nb * FH, z));
      ctx.strokeStyle = rgba(ACC, 0.7 * a); ctx.stroke();
      let topY = nb * FH;
      if (e >= 1) {                                         // planta en ejecución (en bucle)
        const p = (t % 8) / 8, hh = Math.min(1, p / 0.55) * FH;
        ctx.beginPath();
        for (const [x, z] of cols) seg(P(x, topY, z), P(x, topY + hh, z));
        ctx.strokeStyle = rgba(ACC, 0.85 * a); ctx.stroke();
        if (p > 0.55) {
          ctx.save(); ctx.setLineDash([4, 3]); ctx.beginPath(); quad(slab(topY + FH));
          ctx.strokeStyle = rgba(ACC, a * (p - 0.55) / 0.45); ctx.stroke(); ctx.restore();
        }
      }
      // andamio en las fachadas visibles
      const sh = (nb + 1) * FH;
      ctx.beginPath();
      for (const f of sides(b).filter(faceVis)) {
        const o = 0.12, n = Math.max(2, Math.round(f.L / 0.32)), bw = f.L / n;
        for (let i = 0; i <= n; i++) seg(fp(f, i * bw, 0, o), fp(f, i * bw, sh * Math.min(1, e), o));
        for (let y = FH / 2; y <= sh * Math.min(1, e) + 1e-6; y += FH / 2) seg(fp(f, 0, y, o), fp(f, f.L, y, o));
        for (let i = 0; i < n; i++) for (let y = 0; y + FH <= sh * Math.min(1, e) + 1e-6; y += FH) {
          if ((i + Math.round(y / FH)) % 2) seg(fp(f, i * bw, y, o), fp(f, (i + 1) * bw, y + FH, o));
        }
      }
      ctx.strokeStyle = rgba(LINE, 0.22 * a); ctx.stroke();
      b.topY = topY;
    }

    // Grúa torre
    function drawCrane(cr, t, e, a) {
      if (e <= 0) return;
      const { x, z } = cr, s = 0.07, Hc = 3.7, top = Hc * e;
      ctx.beginPath();
      for (const [dx, dz] of [[-s, -s], [s, -s], [s, s], [-s, s]]) seg(P(x + dx, 0, z + dz), P(x + dx, top, z + dz));
      for (let y = 0; y + 0.18 <= top; y += 0.18) {
        seg(P(x - s, y, z - s), P(x + s, y + 0.18, z - s));
        seg(P(x + s, y, z - s), P(x + s, y + 0.18, z + s));
        seg(P(x + s, y, z + s), P(x - s, y + 0.18, z + s));
        seg(P(x - s, y, z + s), P(x - s, y + 0.18, z - s));
      }
      ctx.strokeStyle = rgba(ACC, 0.8 * a); ctx.stroke();
      if (e < 1) return;
      const th = 2.35 + Math.sin(t * 0.12) * 0.75, dx = Math.cos(th), dz = Math.sin(th), px = -dz * 0.05, pz = dx * 0.05;
      const L = 3.0, Lc = 1.0;
      const J = (u, y, side = 0) => P(x + dx * u + px * side, y, z + dz * u + pz * side);
      const topChord = (u) => top + 0.16 * (1 - u / L);
      ctx.beginPath();
      seg(J(-Lc, top, 1), J(L, top, 1)); seg(J(-Lc, top, -1), J(L, top, -1));      // cordones inferiores
      seg(J(0, top + 0.16, 0), J(L, top, 0));                                       // cordón superior
      for (let u = 0; u + 0.2 <= L; u += 0.2) seg(J(u, top, (u / 0.2) % 2 ? 1 : -1), J(u + 0.1, topChord(u + 0.1), 0));
      for (let u = 0.1; u + 0.1 <= L; u += 0.2) seg(J(u, topChord(u), 0), J(u + 0.1, top, ((u - 0.1) / 0.2) % 2 ? -1 : 1));
      const peak = P(x, top + 0.7, z);
      seg(peak, J(0, top, 1)); seg(peak, J(0, top, -1)); seg(peak, J(L * 0.65, topChord(L * 0.65), 0)); seg(peak, J(-Lc, top, 0));
      // contrapeso
      quad([J(-Lc + 0.05, top, 1.6), J(-Lc + 0.3, top, 1.6), J(-Lc + 0.3, top - 0.28, 1.6), J(-Lc + 0.05, top - 0.28, 1.6)]);
      // cabina
      quad([J(0.08, top, 2), J(0.22, top, 2), J(0.22, top - 0.14, 2), J(0.08, top - 0.14, 2)]);
      ctx.strokeStyle = rgba(ACC, 0.85 * a); ctx.stroke();
      // carro, cable y carga
      const ph = t * 0.32;
      const u = 0.7 + (0.5 + 0.5 * Math.sin(ph)) * (L - 1.0);
      const low = (cr.site.topY || 1) + 0.45, hy = top - 0.35 - (0.5 + 0.5 * Math.sin(ph * 2 + 1.2)) * Math.max(0, top - 0.35 - low);
      const hx = x + dx * u, hz = z + dz * u;
      ctx.beginPath();
      quad([J(u - 0.06, top, 1), J(u + 0.06, top, 1), J(u + 0.06, top, -1), J(u - 0.06, top, -1)]);
      seg(P(hx - 0.02, top, hz), P(hx - 0.02, hy, hz)); seg(P(hx + 0.02, top, hz), P(hx + 0.02, hy, hz));
      seg(P(hx, hy, hz), P(hx - 0.12, hy - 0.12, hz - 0.12)); seg(P(hx, hy, hz), P(hx + 0.12, hy - 0.12, hz + 0.12));
      ctx.strokeStyle = rgba(ACC, 0.7 * a); ctx.stroke();
      const lb = { x0: hx - 0.13, x1: hx + 0.13, z0: hz - 0.13, z1: hz + 0.13 };
      const ld = [P(lb.x0, hy - 0.12, lb.z0), P(lb.x1, hy - 0.12, lb.z0), P(lb.x1, hy - 0.12, lb.z1), P(lb.x0, hy - 0.12, lb.z1)];
      const lu = [P(lb.x0, hy - 0.22, lb.z0), P(lb.x1, hy - 0.22, lb.z0), P(lb.x1, hy - 0.22, lb.z1), P(lb.x0, hy - 0.22, lb.z1)];
      ctx.beginPath(); quad(ld); quad(lu); for (let i = 0; i < 4; i++) seg(ld[i], lu[i]);
      ctx.fillStyle = rgba(ACC, 0.12 * a); ctx.fill(); ctx.strokeStyle = rgba(ACC, 0.9 * a); ctx.stroke();
      // baliza en la punta
      if (Math.sin(t * 3) > 0.2) {
        const tip = J(L, top, 0);
        ctx.fillStyle = "rgba(255,80,96,.95)"; ctx.beginPath(); ctx.arc(tip[0], tip[1], 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,80,96,.2)"; ctx.beginPath(); ctx.arc(tip[0], tip[1], 7, 0, Math.PI * 2); ctx.fill();
      }
    }

    function drawTree(tr, e, a) {
      if (e <= 0) return;
      const g = ease(e), base = P(tr.x, 0, tr.z), top = P(tr.x, 0.22 * g, tr.z), c0 = P(tr.x, 0.32 * g, tr.z);
      const r = Math.abs(P(tr.x + 0.12, 0.32, tr.z)[0] - P(tr.x - 0.12, 0.32, tr.z)[0]) / 2 + 1.5;
      ctx.beginPath(); seg(base, top); ctx.strokeStyle = rgba(LINE, 0.3 * a); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(c0[0], c0[1], r * g, r * 0.85 * g, 0, 0, Math.PI * 2);
      ctx.fillStyle = BGF; ctx.fill(); ctx.strokeStyle = rgba(LINE, 0.32 * a); ctx.stroke();
    }

    function ground() {
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const [x0, z0, x1, z1] of blocks) quad([P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1)]);
      ctx.strokeStyle = rgba(LINE, 0.09); ctx.stroke();
      ctx.save(); ctx.setLineDash([5, 7]); ctx.beginPath();
      for (const s of ST) { seg(P(-6.6, 0, s), P(6.6, 0, s)); seg(P(s, 0, -6.6), P(s, 0, 6.6)); }
      ctx.strokeStyle = rgba(LINE, 0.1); ctx.stroke(); ctx.restore();
    }

    const t0 = performance.now();
    function frame(now) {
      if (!reduced) requestAnimationFrame(frame);   // con menos movimiento, un solo dibujo fijo
      if (!visible && !reduced) return;
      const t = (now - t0) / 1000;
      mx += (tmx - mx) * 0.04; my += (tmy - my) * 0.04;
      ctx.clearRect(0, 0, W, H);
      const wide = W > 860;
      // Cámara de grúa: empieza pegada a la obra y sube hasta ver la ciudad; al bajar la página, sobrevuela
      const rise = reduced ? 1 : craneEase((t - 0.9) / 4.2);
      const away = reduced ? 0 : Math.min(1, scrollY / innerHeight);
      const yaw = (reduced ? 0.75 : 0.75 + Math.sin(t * 0.05) * 0.35) + mx * 0.5 - (1 - rise) * 0.45 + away * 0.3;
      const pitch = 0.5 + my * 0.12 - (1 - rise) * 0.3 + away * 0.28, dist = 17;
      cam = {
        cs: Math.cos(yaw), sn: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch), dist,
        fov: wide ? Math.min(W, H * 1.5) * 1.12 : Math.min(W * 1.15, H * 1.25),
        cx: W * (wide ? 0.68 : 0.5), cy: H * (wide ? 0.65 : 0.6),
      };
      cam.fov *= (1 + (1 - rise) * 1.1) * (1 + away * 0.3);
      if (rise < 1) {
        const q = P(1.3, 1.5, -1.5);
        cam.cx += (W * (wide ? 0.68 : 0.5) - q[0]) * (1 - rise);
        cam.cy += (H * (wide ? 0.5 : 0.52) - q[1]) * (1 - rise);
      }
      cam.wx = -dist * cam.cp * cam.sn; cam.wy = dist * cam.sp; cam.wz = -dist * cam.cp * cam.cs;
      ground();
      const order = items.map((b) => ({ b, d: Math.hypot(cam.wx - b.cx, cam.wz - b.cz) })).sort((p, q) => q.d - p.d);
      const pins = [];
      for (const { b, d } of order) {
        const e = reduced ? 1 : ease((t - 0.7 - b.delay) / 1.8);
        const a = 1 - Math.max(0, Math.min(0.7, (d - 10) / 14));
        if (b.type === "tree") { drawTree(b, reduced ? 1 : (t - 0.7 - b.delay) / 1.2, a); continue; }
        if (e <= 0) continue;
        if (b.type === "apt") { const h = drawApt(b, t, e, a); if (b.hot && e >= 1) pins.push([b, h]); }
        else if (b.type === "house") drawHouse(b, t, e, a);
        else if (b.type === "site") drawSite(b, t, e, a);
        else if (b.type === "crane") drawCrane(b, t, e, a);
      }
      ctx.font = "12px JetBrains Mono, monospace";
      for (const [b, h] of pins) {
        const p0 = P(b.cx, h + 0.2, b.cz), p1 = P(b.cx, h + 0.75, b.cz);
        ctx.strokeStyle = rgba(ACC, 0.7); ctx.beginPath(); seg(p0, p1); ctx.stroke();
        ctx.fillStyle = rgba(ACC, 1); ctx.beginPath(); ctx.arc(p1[0], p1[1], 3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgba(ACC, 0.4); ctx.beginPath(); ctx.arc(p1[0], p1[1], 7 + Math.sin(t * 3) * 2, 0, Math.PI * 2); ctx.stroke();
        if (wide) ctx.fillText("EN VENTA", p1[0] + 12, p1[1] + 3);
      }
    }
    requestAnimationFrame(frame);
  })();

  /* ---------------- Promociones ---------------- */
  const ESTADO = { venta: "En venta", completo: "Sin viviendas libres", obra: "Obra realizada" };
  const PROJECTS = [
    { n: "Edificio Góngora", c: "Pontevedra", s: "venta", img: "gongora.jpg", d: "Avenida Eduardo Pondal nº 55, Pontevedra.", u: "obras/edificio-gongora/" },
    { n: "Edificio Berceo", c: "Pontevedra", s: "completo", img: "berceo.jpg", d: "Avenida Eduardo Pondal, esquina Rúa 12 de Novembro.", u: "obras/edificio-berceo/" },
    { n: "Urbanización Casares Golf", c: "Casares · Málaga", s: "venta", img: "casares.jpg", d: "Viviendas en Casares, en la Costa del Sol.", u: "obras/casares/" },
    { n: "Urbanización Villa Matilde", c: "Manilva · Málaga", s: "venta", img: "villa-matilde.jpg", d: "Cuatro bloques de viviendas y locales, con amplias zonas verdes y vistas a la Costa del Sol.", u: "obras/urbanizacion-villa-matilde/" },
    { n: "Edificio Cantares", c: "Pontevedra", s: "obra", img: "cantares.jpg", d: "Calle Ramón Peña nº 9, Pontevedra.", u: "obras/edificio-cantares/" },
    { n: "Edificio Follas Novas", c: "Pontevedra", s: "obra", img: "follas-novas.jpg", d: "Edificio de 19 viviendas en la Rúa Rosalía de Castro.", u: "obras/edificio-follas-novas/" },
    { n: "Edificio Clarín", c: "Pontevedra", s: "obra", img: "clarin.jpg", d: "Obra realizada en Pontevedra.", u: "obras/edificio-clarin/" },
    { n: "Edificio Tesoro", c: "Pontevedra", s: "obra", img: "tesoro.jpg", d: "Obra realizada en Pontevedra.", u: "obras/edificio-tesoro/" },
    { n: "Edificio Andrés Muruais", c: "Pontevedra", s: "obra", img: "muruais.jpg", d: "Sede de nuestras oficinas centrales.", u: "obras/263/" },
  ];
  $("#cards").innerHTML = PROJECTS.map((p) => `
    <article class="card" data-status="${p.s}">
      <a class="card__link" href="${p.u}">
        <div class="card__visual"><img src="assets/img/${p.img}" alt="${p.n}" loading="lazy" width="900" height="604" /><span class="card__go" aria-hidden="true">→</span></div>
        <div class="card__body">
          <div class="card__meta mono"><span class="tag tag--${p.s}">${ESTADO[p.s]}</span><span>${p.c}</span></div>
          <h3>${p.n}</h3>
          <p>${p.d}</p>
        </div>
      </a>
    </article>`).join("");

  if (fine) $$(".card").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 5}deg) rotateY(${(px - 0.5) * 6}deg)`;
    });
    el.addEventListener("mouseleave", () => (el.style.transform = ""));
  });

  // Tamaños: una grande con dos al lado y luego filas desiguales, sin dejar huecos
  function sizeCards(shown) {
    const n = shown.length, sizes = n > 2 ? ["big", 2, 2] : [];
    const rows = [[3, 3], [4, 2]];
    for (let r = 0; sizes.length < n; r++) sizes.push(...(n - sizes.length === 1 ? [6] : rows[r % 2]));
    shown.forEach((c, i) => {
      c.classList.remove("s-big", "s-2", "s-3", "s-4", "s-6");
      c.classList.add("s-" + sizes[i]);
    });
  }
  sizeCards($$(".card"));

  // Filters
  $$(".filter").forEach((btn) => btn.addEventListener("click", () => {
    $$(".filter").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-pressed", b === btn); });
    const f = btn.dataset.filter;
    const shown = $$(".card").filter((c) => !(c.hidden = f !== "all" && c.dataset.status !== f));
    $$(".card").forEach((c) => c.getAnimations().forEach((a) => a.finish()));   // si aún se estaban repartiendo, a su sitio
    sizeCards(shown);
    $("#filterStatus").textContent = `${shown.length} promociones`;
  }));

  /* ---------------- Reveal / counters / gauges ---------------- */
  // Cifras en rodillo: cada dígito gira hasta su valor
  function rollNumber(el) {
    const text = (el.dataset.prefix || "") + el.dataset.to;
    if (reduced) { el.textContent = text; return; }
    el.innerHTML = `<span class="sr">${text}</span><span class="roll" aria-hidden="true"></span>`;
    const roll = $(".roll", el), cols = [];
    [...text].forEach((ch, i) => {
      const col = document.createElement("span");
      col.className = "roll__col";
      if (/\d/.test(ch)) {
        const n = 10 + +ch;
        col.innerHTML = Array.from({ length: n + 2 }, (_, k) => `<i>${k % 10}</i>`).join("");
        col.style.transitionDelay = i * 0.12 + "s";
        cols.push([col, n]);
      } else col.innerHTML = `<i>${ch}</i>`;
      roll.append(col);
    });
    roll.getBoundingClientRect();
    cols.forEach(([col, n]) => (col.style.transform = `translateY(${-n}em)`));
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add("is-in");
      $$(".count", el).forEach(rollNumber);
      if (el.classList.contains("tech__panel")) startPanel();
      io.unobserve(el);
    });
  }, { threshold: 0.15 });
  $$(".reveal, .stat, .tech__panel, .footer").forEach((el, i) => {
    if (el.classList.contains("reveal")) el.style.transitionDelay = (i % 4) * 0.08 + "s";
    io.observe(el);
  });

  /* ---------------- Parking panel ---------------- */
  let panelStarted = false;
  function startPanel() {
    if (panelStarted) return; panelStarted = true;
    $$(".gauge").forEach((g, i) => {
      const fg = $(".gauge__fg", g);
      fg.style.stroke = i === 0 ? "var(--accent)" : "var(--accent-2)";
      const end = 314.16 * (1 - +g.dataset.value / +g.dataset.max);
      fg.style.transition = "none"; fg.style.strokeDashoffset = end;
      if (reduced) return;
      // Autotest de aguja: recorre toda la escala y vuelve a su valor real
      fg.animate([
        { strokeDashoffset: 314.16, easing: "cubic-bezier(.2,.8,.3,1)" },
        { strokeDashoffset: 0, offset: 0.4, easing: "cubic-bezier(.5,0,.3,1)" },
        { strokeDashoffset: Math.min(314, end + 9), offset: 0.8, easing: "ease-in-out" },
        { strokeDashoffset: end },
      ], { duration: 1700, delay: i * 140, fill: "backwards" });
      $("b", g).animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1.12)", offset: 0.6 }, { opacity: 1, transform: "none" }],
        { duration: 450, delay: 1150 + i * 140, fill: "backwards", easing: "ease-out" });
    });
  }

  /* ---------------- Configurador ---------------- */
  (function configurator() {
    const form = $("#configForm");
    const area = $("#area"), areaOut = $("#areaOut");
    const ZONES = { pontevedra: "Edificio Góngora", malaga: "Casares · Villa Matilde", otra: "Consúltanos" };
    let rooms = [], anim = 0, animStart = 0, state;

    function read() {
      const fd = new FormData(form);
      return { beds: +fd.get("beds"), area: +fd.get("area"), zone: fd.get("zone"), extras: fd.getAll("extra") };
    }

    // Binary space partition by weights
    function layout(items, x, y, w, h, out) {
      if (items.length === 1) { out.push({ ...items[0], x, y, w, h }); return; }
      const total = items.reduce((s, i) => s + i.weight, 0);
      let acc = 0, k = 0;
      while (k < items.length - 1 && acc + items[k].weight <= total / 2) acc += items[k++].weight;
      if (k === 0) { acc = items[0].weight; k = 1; }
      const a = items.slice(0, k), b = items.slice(k), f = acc / total;
      if (w >= h) { layout(a, x, y, w * f, h, out); layout(b, x + w * f, y, w * (1 - f), h, out); }
      else { layout(a, x, y, w, h * f, out); layout(b, x, y + h * f, w, h * (1 - f), out); }
    }

    function buildRooms(s) {
      const baths = Math.max(1, Math.ceil(s.beds / 2));
      const list = [{ name: "Salón-cocina", weight: 0.36 }];
      for (let i = 0; i < s.beds; i++) list.push({ name: i === 0 ? "Dormitorio principal" : `Dormitorio ${i + 1}`, weight: i === 0 ? 0.17 : 0.12 });
      for (let i = 0; i < baths; i++) list.push({ name: "Baño", weight: 0.06 });
      list.push({ name: "Distribuidor", weight: 0.06 });
      const sum = list.reduce((a, r) => a + r.weight, 0);
      list.forEach((r) => (r.m2 = Math.round((r.weight / sum) * s.area)));
      return list;
    }

    function update() {
      state = read();
      areaOut.textContent = state.area;
      area.style.setProperty("--fill", ((state.area - 50) / 130) * 100 + "%");
      rooms = buildRooms(state);
      $("#rRooms").textContent = rooms.length;
      $("#rBaths").textContent = rooms.filter((r) => r.name === "Baño").length;
      $("#rZone").textContent = ZONES[state.zone];
      animStart = performance.now();
      if (!anim) anim = requestAnimationFrame(draw);
    }

    function draw(now) {
      const { ctx, w, h } = fitCanvas(plan);
      const p = reduced ? 1 : Math.min(1, (now - animStart) / 900);
      const e = 1 - Math.pow(1 - p, 3);
      const [col, fg, muted] = ["--accent", "--fg", "--muted"].map((n) => token(plan, n));
      ctx.clearRect(0, 0, w, h);
      const terr = state.extras.includes("terraza");
      const ratio = 1.45;
      const scale = Math.sqrt(state.area / 180);
      const maxW = w * 0.78, maxH = h * (terr ? 0.62 : 0.74);
      let pw = maxW * (0.55 + 0.45 * scale), ph = pw / ratio;
      if (ph > maxH) { ph = maxH; pw = ph * ratio; }
      const ox = (w - pw) / 2, oy = (h - ph - (terr ? h * 0.14 : 0)) / 2;
      const out = []; layout(rooms, ox, oy, pw, ph, out);

      ctx.lineWidth = 1;
      out.forEach((r, i) => {
        const d = Math.max(0, Math.min(1, e * 1.6 - i * 0.08));
        ctx.fillStyle = r.name === "Salón-cocina" ? hexA(col, 0.10 * d) : hexA(fg, 0.025 * d);
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = hexA(col, 0.75 * d);
        dashRect(ctx, r.x, r.y, r.w, r.h, d);
        if (d > 0.6 && r.w > 52 && r.h > 42) {
          ctx.globalAlpha = (d - 0.6) / 0.4;
          ctx.fillStyle = fg; ctx.font = "500 13px Space Grotesk, sans-serif";
          const nm = r.w < 110 ? r.name.replace("Dormitorio principal", "Dorm. ppal").replace("Dormitorio", "Dorm.").replace("Salón-cocina", "Salón") : r.name;
          ctx.fillText(nm, r.x + 10, r.y + 20);
          ctx.fillStyle = muted; ctx.font = "12px JetBrains Mono, monospace";
          ctx.fillText(r.m2 + " M²", r.x + 10, r.y + 36);
          ctx.globalAlpha = 1;
        }
      });
      // outer wall
      ctx.lineWidth = 3; ctx.strokeStyle = hexA(fg, 0.9 * e);
      ctx.strokeRect(ox, oy, pw, ph);
      // terrace
      if (terr) {
        const ty = oy + ph + 8, th = h * 0.11;
        ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.strokeStyle = hexA(col, 0.6 * e);
        ctx.strokeRect(ox, ty, pw * 0.6, th); ctx.setLineDash([]);
        ctx.fillStyle = hexA(muted, e); ctx.font = "12px JetBrains Mono, monospace";
        ctx.fillText("TERRAZA", ox + 10, ty + th / 2 + 4);
      }
      // extras
      let ex = ox + pw;
      ctx.font = "12px JetBrains Mono, monospace";
      ["garaje", "trastero"].filter((k) => state.extras.includes(k)).forEach((k) => {
        const label = k === "garaje" ? "+ GARAJE" : "+ TRASTERO";
        const tw = ctx.measureText(label).width + 16;
        ex -= tw;
        ctx.lineWidth = 1; ctx.strokeStyle = hexA(col, 0.6 * e); ctx.strokeRect(ex, oy + ph + 14, tw, 22);
        ctx.fillStyle = hexA(col, e); ctx.fillText(label, ex + 8, oy + ph + 29);
        ex -= 8;
      });
      // dimensions
      ctx.fillStyle = muted; ctx.font = "12px JetBrains Mono, monospace";
      const side = Math.sqrt(state.area * ratio);
      ctx.fillText(side.toFixed(1) + " M", ox + pw / 2 - 16, oy - 10);
      ctx.save(); ctx.translate(ox - 10, oy + ph / 2 + 16); ctx.rotate(-Math.PI / 2);
      ctx.fillText((state.area / side).toFixed(1) + " M", 0, 0); ctx.restore();
      // compass
      ctx.strokeStyle = hexA(fg, 0.3); ctx.beginPath(); ctx.arc(w - 30, 30, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(w - 30, 20); ctx.lineTo(w - 26, 32); ctx.lineTo(w - 34, 32); ctx.fill();
      ctx.fillStyle = muted; ctx.fillText("N", w - 33, 56);

      if (p < 1) anim = requestAnimationFrame(draw); else anim = 0;
    }

    function dashRect(ctx, x, y, w, h, d) {
      const per = 2 * (w + h);
      ctx.setLineDash([per * d, per]);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);
    }
    function hexA(hex, a) {
      const n = parseInt(hex.slice(1), 16);
      return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
    }

    form.addEventListener("input", update);
    addEventListener("tema", update);
    addEventListener("resize", () => { animStart = performance.now() - 2000; if (!anim) anim = requestAnimationFrame(draw); });
    update();
  })();

  /* ---------------- Contacto ---------------- */
  const cf = $("#contactForm");
  const status = $("#formStatus");
  // Desde una ficha se llega con ?interes=…: la promoción queda ya elegida
  const wanted = new URLSearchParams(location.search).get("interes");
  if (wanted) {
    const sel = $("#f-interest");
    if (![...sel.options].some((o) => o.value === wanted)) sel.add(new Option(wanted.slice(0, 80)), sel.options[1]);
    sel.value = wanted.slice(0, 80);
  }
  const ERRORS = {
    name: "Escribe tu nombre.",
    email: "Escribe un email válido, por ejemplo nombre@correo.com.",
    interest: "Elige qué te interesa.",
    privacy: "Marca la casilla para aceptar la política de privacidad.",
  };
  const required = $$("[required]", cf);
  const isValid = (el) => el.checkValidity() && (el.type === "checkbox" || el.value.trim() !== "");
  const mark = (el, ok) => {
    el.closest(".field, .consent").classList.toggle("is-error", !ok);
    el.setAttribute("aria-invalid", !ok);
    $("#e-" + el.name).textContent = ok ? "" : ERRORS[el.name];
  };
  required.forEach((el) => el.addEventListener("input", () => {
    if (el.getAttribute("aria-invalid") === "true" && isValid(el)) mark(el, true);
  }));
  cf.addEventListener("submit", (e) => {
    e.preventDefault();
    status.textContent = "";
    required.forEach((el) => mark(el, isValid(el)));
    const bad = required.find((el) => !isValid(el));
    if (bad) { bad.focus(); return; }
    // La web no tiene servidor: la consulta sale desde el correo del visitante
    const fd = new FormData(cf), msg = fd.get("message").trim();
    const body = [`Nombre: ${fd.get("name").trim()}`, `Email: ${fd.get("email").trim()}`, `Me interesa: ${fd.get("interest")}`];
    if (msg) body.push("", msg);
    location.href = "mailto:info@construcuatro.com?subject=" + encodeURIComponent("Consulta web: " + fd.get("interest")) +
      "&body=" + encodeURIComponent(body.join("\r\n"));
    status.textContent = "Falta un paso: pulsa enviar en tu programa de correo. Si no se ha abierto, escríbenos a info@construcuatro.com o llama al 986 851 480.";
  });
})();
