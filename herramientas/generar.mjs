// Crea las páginas interiores a partir de la carpeta contenido/. Uso: node herramientas/generar.mjs
// Las rutas (obras/edificio-gongora/, aviso-legal/...) son las mismas que en construcuatro.com.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const V = "20261229";   // cambiar al tocar estilos o código, para que el navegador cargue lo nuevo
const SITE = "https://uxiosobral.github.io/construcuatro-web/";   // cambiar si la web pasa a otro dominio
const read = (f) => readFileSync(join(ROOT, "contenido", f), "utf8");
const { edificios, parking } = JSON.parse(read("edificios.json"));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ESTADO = { venta: "En venta", completo: "Sin viviendas libres", obra: "Obra realizada" };

function page(path, { title, desc, body, image }) {
  const up = "../".repeat(path.split("/").filter(Boolean).length);
  const nav = [["#nosotros", "Nosotros"], ["obras/", "Promociones"], ["inmuebles/", "Inmuebles"], ["parking-campolongo/", "Parking"], ["#distribucion", "Tu vivienda"]]
    .map(([h, t]) => `<a href="${up}${h}"${h === path ? ' class="is-active" aria-current="page"' : ""}>${t}</a>`).join("\n      ");
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)} — Construcuatro</title>
  <meta name="description" content="${esc(desc)}" />
  <meta name="theme-color" content="#ffffff" />
  <meta property="og:title" content="${esc(title)} — Construcuatro" />
  <meta property="og:description" content="${esc(desc)}" />${image ? `\n  <meta property="og:image" content="${SITE}${image}" />` : ""}
  <link rel="icon" href="${up}assets/img/favicon.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="${up}assets/styles.css?v=${V}" />
  <link rel="stylesheet" href="${up}assets/visual.css?v=${V}" />
  <link rel="stylesheet" href="${up}assets/ficha.css?v=${V}" />
  <link rel="stylesheet" href="${up}assets/tono.css?v=${V}" />
</head>
<body>
  <a class="skip" href="#top">Saltar al contenido</a>
  <header class="nav" id="nav">
    <a href="${up}" class="nav__logo" aria-label="Construcuatro, inicio">
      <img src="${up}assets/img/logo-azul.png" alt="construcuatro" width="141" height="25" />
    </a>
    <button class="nav__burger" id="burger" aria-label="Abrir menú" aria-controls="navLinks" aria-expanded="false"><span></span><span></span></button>
    <nav class="nav__links" id="navLinks" aria-label="Principal">
      ${nav}
      <a href="${up}#contacto" class="nav__contact">Contacto</a>
    </nav>
    <a href="${up}#contacto" class="btn btn--ghost nav__cta">Contacto</a>
  </header>

  <main id="top" class="page" tabindex="-1">
${body(up)}
  </main>

  <footer class="footer">
    <div class="footer__row mono">
      <span>© <span id="year">2026</span> Construcuatro S.A.</span>
      <span><a href="${up}aviso-legal/">Aviso legal</a> · <a href="${up}politica-de-privacidad/">Privacidad</a> · <a href="${up}politica-de-cookies/">Cookies</a></span>
      <a href="#top">Volver arriba ↑</a>
    </div>
  </footer>
  <script src="${up}assets/ficha.js?v=${V}" defer></script>
</body>
</html>
`;
  mkdirSync(join(ROOT, path), { recursive: true });
  writeFileSync(join(ROOT, path, "index.html"), html);
}

/* ---------- Piezas ---------- */
const crumbs = (up, here, ...mid) => `    <nav class="crumbs mono" aria-label="Estás en"><a href="${up}">Inicio</a><span aria-hidden="true">/</span>${mid.map(([h, t]) => `<a href="${up}${h}">${t}</a><span aria-hidden="true">/</span>`).join("")}<span aria-current="page">${esc(here)}</span></nav>`;
const src = (dir, f, m = "") => `assets/obras/${dir}/${f.f}${m}.webp`;
const alt = (name, f) => (f.texto ? `${name}: ${f.texto.charAt(0).toLowerCase()}${f.texto.slice(1)}` : name);
const ask = (up, what) => `${up}?interes=${encodeURIComponent(what)}#contacto`;
const mainPhoto = (up, dir, name, f) => `<button class="ficha__main" type="button" data-photo="${up}${src(dir, f)}" aria-label="Ampliar foto: ${esc(alt(name, f))}" style="max-width:${Math.round(f.w * 1.4)}px"><img src="${up}${src(dir, f)}" alt="${esc(alt(name, f))}" width="${f.w}" height="${f.h}" /></button>`;
const gallery = (up, dir, name, fotos) => `
    <section class="ficha__block">
      <h2>Galería</h2>
      <div class="gallery">
${fotos.map((f) => `        <button type="button" data-photo="${up}${src(dir, f)}" aria-label="Ampliar foto: ${esc(alt(name, f))}"><img src="${up}${src(dir, f, "-m")}" alt="${esc(alt(name, f))}" loading="lazy" width="${f.w}" height="${f.h}" /></button>`).join("\n")}
      </div>
    </section>`;
const VIEWER = `
    <dialog class="viewer" id="viewer" aria-label="Fotos ampliadas">
      <button class="viewer__close" type="button" aria-label="Cerrar">✕</button>
      <button class="viewer__prev" type="button" aria-label="Foto anterior">←</button>
      <button class="viewer__next" type="button" aria-label="Foto siguiente">→</button>
      <img alt="" />
      <p aria-live="polite"></p>
    </dialog>`;
const contact = (up, title, what) => `
    <section class="ficha__block ficha__ask">
      <div><h2>${esc(title)}</h2><p>Llámanos al <a href="tel:+34986851480">986 851 480</a> o escríbenos.</p></div>
      <a class="btn btn--solid" href="${ask(up, what)}">Pedir información <i>→</i></a>
    </section>`;
const free = (b) => b.disponibilidad.flatMap((g) => g.inmuebles.filter((x) => x.libre).map((x) => ({ g: g.grupo, n: x.n })));

/* ---------- Fichas ---------- */
function stock(b) {
  if (!b.disponibilidad.length) return "";
  if (!free(b).length) return `
    <section class="ficha__block ficha__text">
      <h2>Disponibilidad</h2>
      <p>Ahora mismo no quedan viviendas libres en ${esc(b.nombre)}. Si te interesa la zona, escríbenos y te contamos qué otras opciones tenemos.</p>
    </section>`;
  const details = (b.viviendas || []).map((v) => `
        <article class="unit"><h3>${esc(v.nombre)}</h3><ul>${v.datos.map((d) => `<li>${esc(d)}</li>`).join("")}</ul></article>`).join("");
  return `
    <section class="ficha__block">
      <h2>Disponibilidad</h2>${details ? `
      <div class="units">${details}
      </div>` : ""}
      <div class="stock">
${b.disponibilidad.map((g) => `        <div class="stock__group"><h3>${esc(g.grupo)}</h3><ul>${g.inmuebles.map((x) => `<li class="${x.libre ? "is-free" : ""}">${esc(x.n)}<span>${x.libre ? "Disponible" : "No disponible"}</span></li>`).join("")}</ul></div>`).join("\n")}
      </div>
    </section>`;
}

for (const b of edificios) {
  const more = b.fotos.length > 1;
  const desc = b.texto[0] || `${b.nombre}, en ${b.ciudad}. ${ESTADO[b.estado]} de Construcuatro.`;
  page(`obras/${b.ruta}/`, {
    title: `${b.nombre} · ${b.ciudad}`, desc, image: src(b.ruta, b.fotos[0]),
    body: (up) => `${crumbs(up, b.nombre, ["obras/", "Promociones"])}
    <div class="ficha__top">
      <div>
        <span class="tag tag--${b.estado === "venta" ? "venta" : "obra"} mono">${ESTADO[b.estado]}</span>
        <h1>${esc(b.nombre)}</h1>
        <p class="ficha__place">${esc(b.direccion || b.ciudad)}</p>
        <div class="ficha__actions">
          <a class="btn btn--solid" href="${ask(up, `${b.nombre} · ${b.ciudad}`)}">Pedir información <i>→</i></a>
${b.visor ? `          <a class="btn btn--ghost" href="${up}visor/${b.ruta}/">Ver pisos en 3D</a>\n` : ""}${b.documentos.map((d) => `          <a class="btn btn--ghost" href="${up}assets/docs/${esc(d.archivo)}" target="_blank" rel="noopener">${esc(d.titulo)} (PDF)</a>\n`).join("")}${b.mapa ? `          <a class="btn btn--ghost" href="https://www.google.com/maps/search/?api=1&amp;query=${b.mapa.join("%2C")}" target="_blank" rel="noopener">Cómo llegar ↗</a>\n` : ""}        </div>
      </div>
      <div class="ficha__media">${mainPhoto(up, b.ruta, b.nombre, b.fotos[0])}</div>
    </div>${b.texto.length ? `
    <section class="ficha__block ficha__text">
      <h2>Descripción</h2>
${b.texto.map((t) => `      <p>${esc(t)}</p>`).join("\n")}
    </section>` : ""}${stock(b)}${b.calidades.length ? `
    <section class="ficha__block">
      <h2>Calidades</h2>
      <ul class="ficha__list">
${b.calidades.map((t) => `        <li>${esc(t)}</li>`).join("\n")}
      </ul>
    </section>` : ""}${more ? gallery(up, b.ruta, b.nombre, b.fotos) : ""}${contact(up, `¿Te interesa ${b.nombre}?`, `${b.nombre} · ${b.ciudad}`)}${VIEWER}`,
  });
}

/* ---------- Todas las promociones ---------- */
page("obras/", {
  title: "Promociones y obras", desc: `Las ${edificios.length} promociones de Construcuatro en Pontevedra, Vigo, Sanxenxo, A Coruña, Oviedo y Málaga.`,
  body: (up) => `${crumbs(up, "Promociones")}
    <h1>Promociones</h1>
    <div class="cards">
${edificios.map((b) => `      <article class="card" data-status="${b.estado}"><a class="card__link" href="${b.ruta}/">
        <div class="card__visual"><img src="${up}${src(b.ruta, b.fotos[0], "-m")}" alt="" loading="lazy" width="${b.fotos[0].w}" height="${b.fotos[0].h}" /><span class="card__go" aria-hidden="true">→</span></div>
        <div class="card__body">
          <div class="card__meta mono"><span class="tag tag--${b.estado === "venta" ? "venta" : "obra"}">${ESTADO[b.estado]}</span><span>${esc(b.ciudad)}</span></div>
          <h2>${esc(b.nombre)}</h2>
          <p>${esc(b.direccion || b.ciudad)}</p>
        </div>
      </a></article>`).join("\n")}
    </div>`,
});

/* ---------- Oficinas, locales y garajes ---------- */
const KINDS = [
  ["oficinas", "Oficinas", /^oficina/i],
  ["locales", "Locales", /^(local|bajo)/i],
  ["garajes", "Garajes, trasteros y bodegas", /^(garaje|plazas de garaje|trastero|bodega)/i],
];
page("inmuebles/", {
  title: "Oficinas, locales y garajes", desc: "Oficinas, locales comerciales y garajes disponibles en venta y alquiler de Construcuatro.",
  body: (up) => `${crumbs(up, "Inmuebles")}
    <h1>Oficinas, locales y garajes</h1>
    <p class="ficha__place">Inmuebles disponibles en venta y alquiler.</p>
${KINDS.map(([id, name, re]) => `    <section class="ficha__block" id="${id}">
      <h2>${name}</h2>
      <div class="rows">
${edificios.map((b) => {
    const by = b.disponibilidad.map((g) => [/alquiler/i.test(g.grupo) || /^venta/i.test(g.grupo) ? g.grupo : "Venta", g.inmuebles.filter((x) => x.libre && re.test(x.n)).map((x) => x.n)]).filter(([, l]) => l.length);
    return by.length ? `        <a class="row" href="${up}obras/${b.ruta}/">
          <img src="${up}${src(b.ruta, b.fotos[0], "-m")}" alt="" loading="lazy" width="${b.fotos[0].w}" height="${b.fotos[0].h}" />
          <span class="row__name"><b>${esc(b.nombre)}</b><small>${esc(b.ciudad)}</small></span>
          <span class="row__units">${by.map(([t, l]) => `<span><em class="mono">${esc(t)}</em> ${esc(l.join(", "))}</span>`).join("")}</span>
          <i aria-hidden="true">→</i>
        </a>` : "";
  }).filter(Boolean).join("\n")}
      </div>
    </section>`).join("\n")}${contact(up, "¿Buscas otro inmueble?", "Oficinas, locales o garajes")}`,
});

/* ---------- Parking ---------- */
page("parking-campolongo/", {
  title: "Parking Campolongo", desc: "Parking Campolongo, en Pontevedra: 718 plazas, abonos, horario y fotos.", image: src("parking-campolongo", parking.fotos[0]),
  body: (up) => `${crumbs(up, "Parking Campolongo")}
    <div class="ficha__top">
      <div>
        <h1>Parking Campolongo</h1>
        <p class="ficha__place">Con 718 plazas de uso público, es el segundo más grande de la ciudad de Pontevedra.</p>
        <div class="ficha__actions">
          <a class="btn btn--solid" href="${ask(up, "Parking Campolongo")}">Contratar un abono <i>→</i></a>
          <a class="btn btn--ghost" href="tel:+34986898015">986 898 015</a>
          <a class="btn btn--ghost" href="tel:+34609309076">609 309 076</a>
        </div>
      </div>
      <div class="ficha__media">${mainPhoto(up, "parking-campolongo", "Parking Campolongo", parking.fotos[0])}</div>
    </div>
    <section class="ficha__block">
      <h2>Abonos</h2>
      <div class="units">
        <article class="unit"><h3>Noches: 70 € al mes</h3><ul><li>Lunes a viernes de 16:00 a 8:00</li><li>Sábados, domingos y festivos, 24 horas</li></ul></article>
        <article class="unit"><h3>Comercial: 70 € al mes</h3><ul><li>Lunes a sábado de 7:00 a 22:00</li><li>Excepto domingos y festivos</li></ul></article>
        <article class="unit"><h3>Completo: 85 € al mes</h3><ul><li>24 horas</li></ul></article>
      </div>
      <p class="ficha__place">IVA incluido.</p>
    </section>
    <section class="ficha__block">
      <h2>Información</h2>
      <ul class="ficha__list">
        <li>Lunes a viernes de 7:00 a 22:00 y sábados de 10:00 a 22:00</li>
        <li>En agosto, de 7:00 a 15:00</li>
        <li>Cerrado domingos y festivos</li>
        <li>Entrada por la calle Eduardo Blanco Amor y salida por la calle de acceso restringido</li>
        <li>3 plantas</li>
        <li>350 plazas destinadas a viviendas</li>
        <li>147 plazas para vehículos grandes</li>
        <li>66 plazas para vehículos industriales</li>
        <li>2 plazas reservadas para personas con movilidad reducida</li>
        <li>Préstamo de paraguas para días de lluvia</li>
        <li>Equipo portátil de arranque de vehículos</li>
        <li>Sistema portátil de inflado de ruedas</li>
      </ul>
    </section>${gallery(up, "parking-campolongo", "Parking Campolongo", parking.fotos)}${VIEWER}`,
});

/* ---------- Páginas legales ---------- */
for (const [path, title] of [["aviso-legal", "Aviso legal"], ["politica-de-privacidad", "Política de privacidad"], ["politica-de-cookies", "Política de cookies"]]) {
  page(`${path}/`, {
    title, desc: `${title} de la web de Construcuatro S.A.`,
    body: (up) => `${crumbs(up, title)}
    <div class="legal">
      <h1>${title}</h1>
${read(`${path}.html`).trimEnd()}
    </div>`,
  });
}
console.log(`Listo: ${edificios.length} fichas, promociones, inmuebles, parking y páginas legales.`);
