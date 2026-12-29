// De dónde sale el estado de cada piso.
// Sin hoja: contenido/edificios.json, la misma lista que usa la web ("libre", y "estado" para "reservado" o "vendido").
// Con hoja de Google: pegar aquí su enlace. Debe poder verla cualquiera con el enlace y tener las columnas
// "Vivienda" (4B) y "Estado" (Libre, Reservado, Vendido o No disponible). No poner en ella datos de compradores.
const HOJA = "";
export const CADA = 30000; // milisegundos entre comprobaciones

const VALIDOS = ["libre", "reservado", "vendido"];

export async function cargaEstados() {
  const lista = window.VISOR_EDIFICIOS || await (await fetch("../../contenido/edificios.json", { cache: "no-store" })).json();
  const b = (Array.isArray(lista) ? lista : Object.values(lista).flat()).find((x) => x?.ruta === "edificio-gongora");
  const pisos = {};
  for (const g of b.disponibilidad) {
    const letra = g.grupo.trim().slice(-1);
    for (const x of g.inmuebles) pisos[parseInt(x.n) + letra] = { estado: x.libre ? "libre" : VALIDOS.slice(1).includes(x.estado) ? x.estado : "ocupado" };
  }
  for (const v of b.viviendas || []) {
    const [, letra, planta] = v.nombre.match(/Vivienda (\w), (\d)/) || [];
    if (pisos[planta + letra]) Object.assign(pisos[planta + letra], { datos: v.datos, plano: "../../assets/docs/" + b.documentos.find((d) => d.titulo === "Planos").archivo });
  }
  if (HOJA) {
    // Con la hoja conectada manda ella: lo que no diga libre, reservado o vendido sale como «No disponible»
    const hoja = HOJA.match(/spreadsheets\/d\/([\w-]+)/), url = hoja ? `https://docs.google.com/spreadsheets/d/${hoja[1]}/gviz/tq?tqx=out:csv&headers=1` : HOJA;
    const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw new Error("hoja " + r.status);
    const filas = (await r.text()).split(/\r?\n/).map((l) => l.split(/[,;]/).map((c) => c.replace(/["ºª\s]/g, "").toLowerCase()));
    if (filas[0][0] !== "vivienda" || filas[0][1] !== "estado") throw new Error("la hoja no tiene las columnas vivienda y estado");
    for (const p of Object.values(pisos)) p.estado = "ocupado";
    for (const [id, estado] of filas.slice(1)) { const p = pisos[id?.toUpperCase()]; if (p && VALIDOS.includes(estado)) p.estado = estado; }
  }
  return { pisos };
}
