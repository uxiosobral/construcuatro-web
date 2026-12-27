/* Construcuatro — menú y visor de fotos de las páginas interiores */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const nav = $("#nav"), links = $("#navLinks"), burger = $("#burger");
  const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const setMenu = (open) => {
    links.classList.toggle("is-open", open);
    document.body.classList.toggle("is-menu", open);
    $$("main, .footer").forEach((el) => (el.inert = open));
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  };
  burger.addEventListener("click", () => setMenu(!links.classList.contains("is-open")));
  $$("a", links).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && links.classList.contains("is-open")) { setMenu(false); burger.focus(); }
  });
  matchMedia("(min-width: 861px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });
  $("#year").textContent = new Date().getFullYear();

  const viewer = $("#viewer");
  if (!viewer) return;
  // La foto principal también sale en la galería: cada imagen cuenta una sola vez
  const buttons = $$("[data-photo]"), photos = [];
  buttons.forEach((b) => { if (!photos.some((p) => p.src === b.dataset.photo)) photos.push({ src: b.dataset.photo, alt: $("img", b).alt }); });
  const img = $("img", viewer), text = $("p", viewer);
  let at = 0;
  const show = (i) => {
    at = (i + photos.length) % photos.length;
    img.src = photos[at].src; img.alt = photos[at].alt;
    text.textContent = `${photos[at].alt} · ${at + 1} de ${photos.length}`;
  };
  buttons.forEach((b) => b.addEventListener("click", () => { show(photos.findIndex((p) => p.src === b.dataset.photo)); viewer.showModal(); }));
  $(".viewer__close", viewer).addEventListener("click", () => viewer.close());
  $(".viewer__prev", viewer).addEventListener("click", () => show(at - 1));
  $(".viewer__next", viewer).addEventListener("click", () => show(at + 1));
  if (photos.length < 2) $$(".viewer__prev, .viewer__next", viewer).forEach((b) => (b.hidden = true));
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(at - 1);
    if (e.key === "ArrowRight") show(at + 1);
  });
  viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });
  let x0 = null;
  viewer.addEventListener("touchstart", (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  viewer.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const d = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1));
  });
})();
