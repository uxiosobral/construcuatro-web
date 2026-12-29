# Construcuatro — web

Propuesta de web para Construcuatro S.A. (construcción y promoción de viviendas, Pontevedra, desde 1991). HTML, CSS y JavaScript sin dependencias.

Publicada con GitHub Pages: https://uxiosobral.github.io/construcuatro-web/

Logo, fotos y contenidos tomados de construcuatro.com.

Las páginas interiores (`obras/`, `inmuebles/`, `parking-campolongo/` y las legales) se crean con `node herramientas/generar.mjs` a partir de `contenido/`. Para cambiar una ficha o marcar un inmueble como vendido, edita `contenido/edificios.json` y vuelve a ejecutarlo; no edites esas páginas a mano.

## Visor 3D (`visor/`)

`visor/edificio-gongora/` enseña el Edificio Góngora en 3D con sus pisos libres, reservados y vendidos. Lee `contenido/edificios.json`: `"libre": true` marca un piso libre; si no lo está, se puede añadir `"estado": "reservado"` o `"vendido"`. En `visor/reservas.js` se puede conectar una hoja de cálculo publicada como CSV para actualizarlo sin tocar el código.

Es la única parte de la web que usa una librería (three.js, copiada en `visor/lib/`). El edificio se dibuja en `visor/edificio.js` con las medidas del plano publicado; las calles y edificios vecinos (`entorno.json`) salen de OpenStreetMap, IGN y Overture Maps.
