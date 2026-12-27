/* Construcuatro — movimiento (ver motion.css). Sin librerías. */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("motion");

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const once = (el, cb, opts) => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); cb(); } }, opts);
    o.observe(el);
  };

  /* ---------------- Títulos palabra a palabra ---------------- */
  $$("h2.reveal").forEach((h) => {
    let i = 0;
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((n) => {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(" "); return; }
        const s = document.createElement("span");
        s.className = "w"; s.textContent = part; s.style.setProperty("--i", i++);
        frag.append(s);
      });
      n.replaceWith(frag);
    });
  });

  /* ---------------- Iconos, filas y pasos ---------------- */
  $$(".pillar__icon > *").forEach((p) => p.setAttribute("pathLength", "1"));
  $$(".estate__col").forEach((c, k) => {
    let d = k * 0.12, gap = 0.2;                       // cada fila cae antes que la anterior
    $$("li", c).forEach((li) => { li.style.setProperty("--d", d.toFixed(2) + "s"); d += gap; gap *= 0.8; });
  });
  const line = $(".timeline");
  $$("li", line).forEach((li, i) => li.style.setProperty("--at", [0.1, 0.62, 0.86, 1.12][i] + "s"));
  once(line, () => line.classList.add("is-run"), { threshold: 0.15 });

  /* ---------------- Fichas repartidas como cartas ---------------- */
  const grid = $("#cards"), cards = $$(".card", grid);
  cards.forEach((c) => c.classList.add("is-waiting"));
  const deal = (card, from, delay) => {
    card.classList.remove("is-waiting");
    card.animate([
      { opacity: 0, transform: from, easing: "cubic-bezier(.3,0,.2,1)" },
      { opacity: 1, offset: 0.25 },
      { transform: "translate3d(0,0,0) rotate(0deg) scale(.985)", offset: 0.8, easing: "ease-out" },
      { opacity: 1, transform: "none" },
    ], { duration: 820, delay, fill: "backwards" });
  };
  if (innerWidth > 860) {
    once(grid, () => {
      const g = grid.getBoundingClientRect(), first = cards[0].getBoundingClientRect();
      const px = g.left + g.width / 2, py = first.top + first.height / 2;   // el mazo, en el centro de la primera fila
      let delay = 0, gap = 170;
      cards.forEach((c, k) => {
        const r = c.getBoundingClientRect();
        const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
        deal(c, `translate3d(${dx}px, ${dy}px, 160px) rotate(${((k * 7) % 9 - 4) * 2.2}deg) scale(.82)`, delay);
        delay += gap; gap *= 0.84;
      });
    }, { rootMargin: "0px 0px -22% 0px" });
  } else {
    cards.forEach((c, k) => once(c, () =>
      deal(c, `translate3d(${k % 2 ? 46 : -46}px, 90px, 0) rotate(${k % 2 ? 5 : -5}deg) scale(.92)`, 0), { threshold: 0.08 }));
  }

  /* ---------------- La palabra se abre a la foto ---------------- */
  (function gate() {
    const root = $("#gate"), stage = $(".gate__stage", root), cv = $(".gate__mask", root);
    const photo = $(".gate__photo", root), pre = $(".gate__pre", root), ctx = cv.getContext("2d");
    const WORD = "HOGAR", bg = () => getComputedStyle(root).getPropertyValue("--bg").trim();
    let BG = bg();
    let W, H, dpr, fs, font, base, stem, zoom, cur = null, visible = false, raf = 0, last = 0;

    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const face = '"Space Grotesk", system-ui, sans-serif';
      ctx.font = `700 100px ${face}`;
      fs = 100 * Math.min(W * (W > 860 ? 0.74 : 0.88), 1500) / ctx.measureText(WORD).width;
      font = `700 ${fs}px ${face}`;
      ctx.font = font;
      const m = ctx.measureText(WORD), cap = m.actualBoundingBoxAscent;
      base = { x: (W - m.width) / 2, y: H / 2 + cap / 2 };
      // Busca el palo izquierdo de la H: el zoom entra por ahí, no por un hueco de la letra
      const w = Math.ceil(fs), t = document.createElement("canvas"); t.width = w; t.height = 1;
      const tc = t.getContext("2d"); tc.font = font; tc.fillText("H", 0, cap * 0.8);
      const px = tc.getImageData(0, 0, w, 1).data;
      let a = 0; while (a < w - 1 && px[a * 4 + 3] < 200) a++;
      let b = a; while (b < w - 1 && px[b * 4 + 3] >= 200) b++;
      stem = { x: base.x + (a + b) / 2, y: H / 2 };
      zoom = (W / Math.max(4, b - a)) * 1.2;
      pre.style.marginTop = `${-cap / 2 - Math.max(56, W * 0.055)}px`;
    }

    function render(p) {
      const inhale = clamp((p - 0.2) / 0.1), t = clamp((p - 0.3) / 0.45);
      const s0 = 1.04 - 0.04 * clamp(p / 0.12) - 0.035 * inhale;
      const S = s0 * Math.pow(zoom / s0, Math.pow(t, 1.8));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (t < 1) {
        const ox = stem.x + (W / 2 - stem.x) * t, k = t ? stem.x : W / 2;
        // Mientras respira escala desde el centro; al entrar, desde el palo de la H
        const cx = t ? ox - (stem.x - W / 2) * (1 - s0) * (1 - t) : W / 2;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = "destination-out";
        ctx.translate(cx, H / 2); ctx.scale(S, S); ctx.translate(-k, -H / 2);
        ctx.font = font; ctx.fillText(WORD, base.x, base.y);
        ctx.globalCompositeOperation = "source-over";
      }
      photo.style.transform = `translate3d(0, ${(2.5 - 5 * clamp(p / 0.75)).toFixed(2)}%, 0) scale(${(1.22 - 0.16 * clamp(p / 0.8)).toFixed(4)})`;
      pre.style.opacity = 1 - clamp((p - 0.18) / 0.12);
      root.classList.toggle("is-open", t > 0.97);
    }

    const target = () => clamp(-root.getBoundingClientRect().top / (root.offsetHeight - H));
    function loop(now) {
      raf = 0;
      const to = target(), dt = Math.min(64, now - last || 16); last = now;
      const next = cur === null ? to : cur + (to - cur) * (1 - Math.exp(-dt / 90));
      const settled = Math.abs(to - next) < 0.0004;
      cur = settled ? to : next;
      render(cur);
      if (!settled) raf = requestAnimationFrame(loop);
    }
    const kick = () => { if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const reset = () => { measure(); render(cur === null ? target() : cur); kick(); };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) cur = null; kick(); }).observe(root);
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", reset);
    addEventListener("tema", () => { BG = bg(); reset(); });
    reset();
    if (document.fonts) document.fonts.load('700 100px "Space Grotesk"', WORD).then(reset, () => {});
  })();
})();
