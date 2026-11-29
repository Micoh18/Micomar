// Misma codificación que el circuito y el programa (circuits/scripts/lib.mjs, programs/micomar/src/state.rs).
export const CELL = 100_000; // 0,1° en microgrados
export const CELLS_PER_ROW = 3600;

export function encodeLatLon(lat: number, lon: number) {
  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) throw new Error("Coordenadas fuera de rango");
  return { latE6: Math.round((lat + 90) * 1e6), lonE6: Math.round((lon + 180) * 1e6) };
}

export const decodeLat = (latE6: number) => latE6 / 1e6 - 90;
export const decodeLon = (lonE6: number) => lonE6 / 1e6 - 180;

export function cellOf(latE6: number, lonE6: number) {
  const cellLatMin = Math.floor(latE6 / CELL) * CELL;
  const cellLonMin = Math.floor(lonE6 / CELL) * CELL;
  return { cellLatMin, cellLonMin, cellId: (cellLatMin / CELL) * CELLS_PER_ROW + cellLonMin / CELL };
}

export function cellFromId(cellId: number) {
  const row = Math.floor(cellId / CELLS_PER_ROW);
  const col = cellId % CELLS_PER_ROW;
  return { cellLatMin: row * CELL, cellLonMin: col * CELL, row, col };
}

const dec1 = (x: number) => (Math.round(Math.abs(x) * 10) / 10).toFixed(1).replace(".", ",");

/** Nombre legible de la zona: su esquina suroeste, p. ej. «38,7°S 71,8°O». */
export function cellLabel(cellLatMin: number, cellLonMin: number) {
  const lat = decodeLat(cellLatMin);
  const lon = decodeLon(cellLonMin);
  // Se nombra por el borde más cercano al ecuador / meridiano 0, como se lee en un mapa.
  const latEdge = lat < 0 ? lat + 0.1 : lat;
  const lonEdge = lon < 0 ? lon + 0.1 : lon;
  return `${dec1(latEdge)}°${lat < 0 ? "S" : "N"} ${dec1(lonEdge)}°${lon < 0 ? "O" : "E"}`;
}

export function formatPoint(latE6: number, lonE6: number) {
  const lat = decodeLat(latE6);
  const lon = decodeLon(lonE6);
  const f = (x: number) => Math.abs(x).toFixed(5).replace(".", ",");
  return `${f(lat)}°${lat < 0 ? "S" : "N"} ${f(lon)}°${lon < 0 ? "O" : "E"}`;
}

/** Posición del punto dentro de su zona, de 0 a 1 (x hacia el este, y hacia el sur). */
export function pointInCell(latE6: number, lonE6: number) {
  const { cellLatMin, cellLonMin } = cellOf(latE6, lonE6);
  return { x: (lonE6 - cellLonMin) / CELL, y: 1 - (latE6 - cellLatMin) / CELL };
}
