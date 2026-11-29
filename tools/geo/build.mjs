// Prepara la base geográfica del mapa a partir de Natural Earth (dominio público):
// costas a escala 1:50 000 000 y lugares poblados. Salida compacta en app/assets/geo/.
// Fuentes (descargar en tools/geo/src/): ne_50m_land.geojson, ne_10m_populated_places_simple.geojson
// de https://github.com/nvkelso/natural-earth-vector (v5.1.2).
// Coordenadas en centésimas de grado desplazadas: x = (lon+180)*100, y = (lat+90)*100.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "..", "app", "assets", "geo");
mkdirSync(OUT, { recursive: true });
const read = (f) => JSON.parse(readFileSync(join(HERE, "src", f), "utf8"));
const q = ([lon, lat]) => [Math.round((lon + 180) * 100), Math.round((lat + 90) * 100)];

const polys = [];
let points = 0;
for (const f of read("ne_50m_land.geojson").features) {
  const list = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of list) {
    const rings = [];
    let b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const ring of poly) {
      const flat = [];
      let px, py;
      for (const c of ring) {
        const [x, y] = q(c);
        if (x === px && y === py) continue;
        flat.push(x, y);
        px = x;
        py = y;
        b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
      }
      if (flat.length >= 6) rings.push(flat);
    }
    if (!rings.length) continue;
    points += rings.reduce((n, r) => n + r.length / 2, 0);
    polys.push({ b, r: rings });
  }
}
writeFileSync(join(OUT, "land.json"), JSON.stringify(polys));

const places = read("ne_10m_populated_places_simple.geojson")
  .features.map((f) => {
    const [x, y] = q(f.geometry.coordinates);
    return [f.properties.name, x, y, f.properties.scalerank];
  })
  .sort((a, b) => a[3] - b[3]);
writeFileSync(join(OUT, "places.json"), JSON.stringify(places));
console.log(`tierra: ${polys.length} polígonos, ${points} puntos · lugares: ${places.length}`);
