/* Construcuatro — interacciones */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const ACCENT = "#5cc8ff";
  const ACCENT2 = "#a9e4ff";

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
  const pctEl = $("#loaderPct");
  const bar = $(".loader__bar span");
  let pct = 0;
  const tick = () => {
    pct = Math.min(100, pct + Math.random() * 18 + 6);
    pctEl.textContent = Math.round(pct);
    bar.style.width = pct + "%";
    if (pct < 100) setTimeout(tick, reduced ? 0 : 90);
    else setTimeout(() => {
      loader.classList.add("is-done");
      document.body.classList.remove("is-loading");
      document.body.classList.add("is-ready");
      setTimeout(() => loader.remove(), 1100);
    }, 250);
  };
  tick();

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
  burger.addEventListener("click", () => {
    const open = links.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  });
  $$("a", links).forEach((a) => a.addEventListener("click", () => {
    links.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
  }));

  const navObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        $$("a", links).forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id));
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("section[id]").forEach((s) => navObs.observe(s));

  /* ---------------- HUD clock ---------------- */
  const hud = $("#hudTime");
  const clock = () => { hud.textContent = new Date().toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid" }); };
  clock(); setInterval(clock, 1000);
  $("#year").textContent = new Date().getFullYear();

  /* ---------------- Hero: ciudad 3D en wireframe ---------------- */
  (function city() {
    const c = $("#city");
    let ctx, W, H;
    const rand = rng(42);
    const N = 9, S = 1;                 // grid N×N, cell size
    const blds = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      if (rand() < 0.28) continue;
      const d = Math.hypot(i - N / 2 + 0.5, j - N / 2 + 0.5);
      const h = (0.6 + rand() * 3.4) * Math.max(0.35, 1.25 - d / 6);
      const inset = 0.12 + rand() * 0.1;
      blds.push({
        x: (i - N / 2) * S + inset, z: (j - N / 2) * S + inset,
        w: S - inset * 2, d: S - inset * 2, h,
        delay: d * 0.12 + rand() * 0.4, hot: rand() < 0.12,
      });
    }
    const particles = Array.from({ length: 70 }, () => ({
      x: (rand() - 0.5) * N, z: (rand() - 0.5) * N, y: rand() * 5, v: 0.004 + rand() * 0.01,
    }));

    let mx = 0, my = 0, tmx = 0, tmy = 0;
    addEventListener("mousemove", (e) => {
      tmx = e.clientX / innerWidth - 0.5;
      tmy = e.clientY / innerHeight - 0.5;
    });

    function resize() { ({ ctx, w: W, h: H } = fitCanvas(c)); }
    resize(); addEventListener("resize", resize);

    const t0 = performance.now();
    let visible = true;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(c);

    function project(x, y, z, cam) {
      // rotate around Y
      const cs = Math.cos(cam.yaw), sn = Math.sin(cam.yaw);
      let X = x * cs - z * sn, Z = x * sn + z * cs, Y = y;
      // rotate around X (pitch)
      const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      const Y2 = Y * cp - Z * sp; Z = Y * sp + Z * cp; Y = Y2;
      Z += cam.dist;
      const f = cam.fov / Z;
      return [cam.cx + X * f, cam.cy - Y * f, Z];
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible) return;
      const t = (now - t0) / 1000;
      mx += (tmx - mx) * 0.04; my += (tmy - my) * 0.04;
      ctx.clearRect(0, 0, W, H);

      const wide = W > 860;
      const cam = {
        yaw: (reduced ? 0.6 : t * 0.06) + mx * 0.6,
        pitch: 0.52 + my * 0.15,
        dist: 13,
        fov: Math.min(W, H * 1.4) * (wide ? 1.05 : 1.3),
        cx: W * (wide ? 0.66 : 0.5),
        cy: H * (wide ? 0.62 : 0.3),
      };

      // Floor grid
      ctx.lineWidth = 1;
      const G = N + 6;
      for (let k = -G / 2; k <= G / 2; k++) {
        const a = project(k, 0, -G / 2, cam), b = project(k, 0, G / 2, cam);
        const a2 = project(-G / 2, 0, k, cam), b2 = project(G / 2, 0, k, cam);
        const alpha = 0.07 * (1 - Math.abs(k) / (G / 2 + 1));
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
        ctx.moveTo(a2[0], a2[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
      }

      // Radar ring
      const ringR = ((t * 1.6) % 9);
      ctx.strokeStyle = `rgba(92,200,255,${0.35 * (1 - ringR / 9)})`;
      ctx.beginPath();
      for (let a = 0; a <= 64; a++) {
        const ang = (a / 64) * Math.PI * 2;
        const p = project(Math.cos(ang) * ringR, 0, Math.sin(ang) * ringR, cam);
        a ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
      }
      ctx.stroke();

      // Buildings
      for (const b of blds) {
        const grow = reduced ? 1 : Math.min(1, Math.max(0, (t - 0.9 - b.delay) / 1.4));
        const e = 1 - Math.pow(1 - grow, 4);
        if (e <= 0) continue;
        const h = b.h * e;
        const cs = [
          [b.x, b.z], [b.x + b.w, b.z], [b.x + b.w, b.z + b.d], [b.x, b.z + b.d],
        ];
        const bot = cs.map(([x, z]) => project(x, 0, z, cam));
        const top = cs.map(([x, z]) => project(x, h, z, cam));
        const depth = (bot[0][2] - 6) / 14;
        const scanY = (t * 0.9) % 5;
        const lit = b.hot || (scanY < h && scanY > h - 0.25);
        const base = lit ? "92,200,255" : "226,238,246";
        const alpha = Math.max(0.12, (lit ? 0.95 : 0.55) - depth * 0.45);

        // translucent roof
        ctx.fillStyle = `rgba(${base},${lit ? 0.12 : 0.03})`;
        ctx.beginPath(); top.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();

        ctx.strokeStyle = `rgba(${base},${alpha})`;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          ctx.moveTo(top[i][0], top[i][1]); ctx.lineTo(top[j][0], top[j][1]);
          ctx.moveTo(bot[i][0], bot[i][1]); ctx.lineTo(bot[j][0], bot[j][1]);
          ctx.moveTo(bot[i][0], bot[i][1]); ctx.lineTo(top[i][0], top[i][1]);
        }
        ctx.stroke();

        // floor lines
        ctx.strokeStyle = `rgba(${base},${alpha * 0.25})`;
        ctx.beginPath();
        for (let y = 0.35; y < h; y += 0.35) {
          const fl = cs.map(([x, z]) => project(x, y, z, cam));
          fl.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
          ctx.closePath();
        }
        ctx.stroke();

        if (b.hot && e >= 1) {
          const p = project(b.x + b.w / 2, h + 0.4 + Math.sin(t * 2 + b.x) * 0.1, b.z + b.d / 2, cam);
          ctx.fillStyle = ACCENT;
          ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(92,200,255,.4)";
          ctx.beginPath(); ctx.arc(p[0], p[1], 7 + Math.sin(t * 3) * 2, 0, Math.PI * 2); ctx.stroke();
        }
      }

      // Particles
      for (const p of particles) {
        if (!reduced) { p.y += p.v; if (p.y > 6) p.y = 0; }
        const q = project(p.x, p.y, p.z, cam);
        ctx.fillStyle = `rgba(169,228,255,${0.6 * (1 - p.y / 6)})`;
        ctx.fillRect(q[0], q[1], 1.6, 1.6);
      }
    }
    requestAnimationFrame(frame);
  })();

  /* ---------------- Promociones ---------------- */
  const PROJECTS = [
    { n: "Edificio Góngora", c: "Pontevedra", s: "venta", img: "gongora.jpg", d: "Avenida Eduardo Pondal nº 55, Pontevedra.", u: "obras/edificio-gongora/" },
    { n: "Edificio Berceo", c: "Pontevedra", s: "venta", img: "berceo.jpg", d: "Avenida Eduardo Pondal, esquina Rúa 12 de Novembro.", u: "obras/edificio-berceo/" },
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
      <a class="card__link" href="https://construcuatro.com/${p.u}" target="_blank" rel="noopener">
        <div class="card__visual"><img src="assets/img/${p.img}" alt="${p.n}" loading="lazy" width="900" height="604" /><span class="card__go" aria-hidden="true">↗</span></div>
        <div class="card__body">
          <div class="card__meta mono"><span class="tag tag--${p.s}">${p.s === "venta" ? "En venta" : "Obra realizada"}</span><span>${p.c}</span></div>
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

  // Filters
  $$(".filter").forEach((btn) => btn.addEventListener("click", () => {
    $$(".filter").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-selected", b === btn); });
    const f = btn.dataset.filter;
    $$(".card").forEach((c) => c.classList.toggle("is-filtered", f !== "all" && c.dataset.status !== f));
  }));

  /* ---------------- Reveal / counters / gauges ---------------- */
  function countUp(el) {
    const to = +el.dataset.to, suffix = el.dataset.suffix || "", prefix = el.dataset.prefix || "";
    const fmt = (v) => (el.dataset.plain ? String(v) : v.toLocaleString("es-ES"));
    const from = el.dataset.plain ? to - 35 : 0;
    const dur = reduced ? 0 : 1800, start = performance.now();
    const step = (now) => {
      const p = dur ? Math.min(1, (now - start) / dur) : 1;
      const v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      el.textContent = prefix + fmt(v) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add("is-in");
      $$(".count", el).forEach(countUp);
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
      fg.style.stroke = i === 0 ? ACCENT : ACCENT2;
      requestAnimationFrame(() => (fg.style.strokeDashoffset = 314.16 * (1 - +g.dataset.value / +g.dataset.max)));
    });
  }

  /* ---------------- Configurador ---------------- */
  (function configurator() {
    const form = $("#configForm");
    const area = $("#area"), areaOut = $("#areaOut");
    const ZONES = { pontevedra: "Góngora · Berceo", malaga: "Casares · Villa Matilde", otra: "Consúltanos" };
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
      const col = ACCENT;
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
        ctx.fillStyle = r.name === "Salón-cocina" ? hexA(col, 0.10 * d) : `rgba(255,255,255,${0.025 * d})`;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = hexA(col, 0.75 * d);
        dashRect(ctx, r.x, r.y, r.w, r.h, d);
        if (d > 0.6 && r.w > 52 && r.h > 34) {
          ctx.globalAlpha = (d - 0.6) / 0.4;
          ctx.fillStyle = "#eef4f8"; ctx.font = "500 12px Space Grotesk, sans-serif";
          const nm = r.w < 110 ? r.name.replace("Dormitorio principal", "Dorm. ppal").replace("Dormitorio", "Dorm.").replace("Salón-cocina", "Salón") : r.name;
          ctx.fillText(nm, r.x + 10, r.y + 20);
          ctx.fillStyle = "#7f97a8"; ctx.font = "10px JetBrains Mono, monospace";
          ctx.fillText(r.m2 + " M²", r.x + 10, r.y + 34);
          ctx.globalAlpha = 1;
        }
      });
      // outer wall
      ctx.lineWidth = 3; ctx.strokeStyle = hexA("#eef4f8", 0.9 * e);
      ctx.strokeRect(ox, oy, pw, ph);
      // terrace
      if (terr) {
        const ty = oy + ph + 8, th = h * 0.11;
        ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.strokeStyle = hexA(col, 0.6 * e);
        ctx.strokeRect(ox, ty, pw * 0.6, th); ctx.setLineDash([]);
        ctx.fillStyle = hexA("#7f97a8", e); ctx.font = "10px JetBrains Mono, monospace";
        ctx.fillText("TERRAZA", ox + 10, ty + th / 2 + 4);
      }
      // extras
      let ex = ox + pw;
      ctx.font = "10px JetBrains Mono, monospace";
      ["garaje", "trastero"].filter((k) => state.extras.includes(k)).forEach((k) => {
        const label = k === "garaje" ? "+ GARAJE" : "+ TRASTERO";
        const tw = ctx.measureText(label).width + 16;
        ex -= tw;
        ctx.lineWidth = 1; ctx.strokeStyle = hexA(col, 0.6 * e); ctx.strokeRect(ex, oy + ph + 14, tw, 22);
        ctx.fillStyle = hexA(col, e); ctx.fillText(label, ex + 8, oy + ph + 29);
        ex -= 8;
      });
      // dimensions
      ctx.fillStyle = "#7f97a8"; ctx.font = "10px JetBrains Mono, monospace";
      const side = Math.sqrt(state.area * ratio);
      ctx.fillText(side.toFixed(1) + " M", ox + pw / 2 - 16, oy - 10);
      ctx.save(); ctx.translate(ox - 10, oy + ph / 2 + 16); ctx.rotate(-Math.PI / 2);
      ctx.fillText((state.area / side).toFixed(1) + " M", 0, 0); ctx.restore();
      // compass
      ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.beginPath(); ctx.arc(w - 30, 30, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(w - 30, 20); ctx.lineTo(w - 26, 32); ctx.lineTo(w - 34, 32); ctx.fill();
      ctx.fillStyle = "#7f97a8"; ctx.fillText("N", w - 33, 56);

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
    addEventListener("resize", () => { animStart = performance.now() - 2000; if (!anim) anim = requestAnimationFrame(draw); });
    update();
  })();

  /* ---------------- Contacto ---------------- */
  const cf = $("#contactForm");
  const status = $("#formStatus");
  cf.addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;
    $$("input[required], select[required]", cf).forEach((el) => {
      const valid = el.type === "checkbox" ? el.checked : el.checkValidity() && el.value.trim() !== "";
      el.closest(".field")?.classList.toggle("is-error", !valid);
      if (!valid) ok = false;
    });
    status.classList.toggle("is-error", !ok);
    if (!ok) { status.textContent = "Revisa los campos marcados y acepta la política de privacidad."; return; }
    const btn = $("button[type=submit]", cf);
    btn.disabled = true; btn.firstChild.textContent = "Enviando… ";
    // TODO: conectar con el backend / CRM. De momento se simula el envío.
    setTimeout(() => {
      status.textContent = "Formulario de demostración: todavía no envía datos. Escríbenos a info@construcuatro.com o llama al 986 851 480.";
      cf.reset(); btn.disabled = false; btn.firstChild.textContent = "Enviar consulta ";
    }, 900);
  });
})();
