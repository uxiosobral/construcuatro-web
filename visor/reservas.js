// De dónde sale el estado de cada piso.
// Ahora: contenido/edificios.json, la misma lista que usa la web. "libre" manda; con "estado" se puede precisar
// ("reservado" o "vendido"). Si se conecta una hoja de cálculo publicada como CSV, basta con poner aquí su dirección:
// columnas "vivienda" (4B) y "estado" (libre, reservado o vendido).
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
    const r = await fetch(HOJA, { cache: "no-store" }); if (!r.ok) throw new Error("hoja " + r.status);
    for (const l of (await r.text()).split(/\r?\n/).slice(1)) {
      const [id, estado] = l.split(/[,;]/).map((s) => s.replace(/["ºª\s]/g, ""));
      if (pisos[id?.toUpperCase()] && VALIDOS.includes(estado?.toLowerCase())) pisos[id.toUpperCase()].estado = estado.toLowerCase();
    }
  }
  return { pisos };
}
