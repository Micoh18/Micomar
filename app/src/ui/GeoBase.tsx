// Base geográfica del mapa: costas reales y nombres de lugares de Natural Earth (dominio
// público), dibujados con los materiales del sistema: tierra verde sobre agua crema.
// Proyección equirectangular, la misma de la cuadrícula: una zona de 0,1° es siempre un cuadrado.
// Los datos vienen en centésimas de grado desplazadas (ver tools/geo/build.mjs).
import { useMemo, useRef } from "react";
import { Circle, G, Path, Text as SvgText } from "react-native-svg";
import { C, F } from "./theme";

type Poly = { b: [number, number, number, number]; r: number[][] };
type Place = [name: string, x: number, y: number, rank: number];
const LAND = require("../../assets/geo/land.json") as Poly[];
const PLACES = require("../../assets/geo/places.json") as Place[];

type Box = [number, number, number, number]; // minX, minY, maxX, maxY (unidades de los datos)

/** Recorte Sutherland–Hodgman de un anillo plano [x0,y0,x1,y1,…] contra un rectángulo. */
function clip(ring: number[], [x0, y0, x1, y1]: Box): number[] {
  let pts = ring;
  const edges: [(x: number, y: number) => boolean, (ax: number, ay: number, bx: number, by: number) => [number, number]][] = [
    [(x) => x >= x0, (ax, ay, bx, by) => [x0, ay + ((by - ay) * (x0 - ax)) / (bx - ax)]],
    [(x) => x <= x1, (ax, ay, bx, by) => [x1, ay + ((by - ay) * (x1 - ax)) / (bx - ax)]],
    [(_, y) => y >= y0, (ax, ay, bx, by) => [ax + ((bx - ax) * (y0 - ay)) / (by - ay), y0]],
    [(_, y) => y <= y1, (ax, ay, bx, by) => [ax + ((bx - ax) * (y1 - ay)) / (by - ay), y1]],
  ];
  for (const [inside, cut] of edges) {
    const out: number[] = [];
    const n = pts.length;
    if (n < 6) return [];
    let ax = pts[n - 2];
    let ay = pts[n - 1];
    let aIn = inside(ax, ay);
    for (let i = 0; i < n; i += 2) {
      const bx = pts[i];
      const by = pts[i + 1];
      const bIn = inside(bx, by);
      if (aIn !== bIn) out.push(...cut(ax, ay, bx, by));
      if (bIn) out.push(bx, by);
      ax = bx;
      ay = by;
      aIn = bIn;
    }
    pts = out;
  }
  return pts.length >= 6 ? pts : [];
}

export function GeoBase({ center, px, w, h }: { center: { row: number; col: number }; px: number; w: number; h: number }) {
  // La tierra se calcula para una región mayor que la pantalla, anclada a un punto fijo;
  // al arrastrar solo se traslada. Se recalcula al salir de esa región o al cambiar el zoom.
  const anchor = useRef({ row: center.row, col: center.col, px, w, h });
  const halfCols = w / px / 2;
  const halfRows = h / px / 2;
  const a = anchor.current;
  if (a.px !== px || a.w !== w || a.h !== h || Math.abs(center.col - a.col) > halfCols || Math.abs(center.row - a.row) > halfRows) {
    anchor.current = { row: center.row, col: center.col, px, w, h };
  }
  const { row: ar, col: ac } = anchor.current;

  const land = useMemo(() => {
    const box: Box = [(ac - halfCols * 2.2) * 10, (ar - halfRows * 2.2) * 10, (ac + halfCols * 2.2) * 10, (ar + halfRows * 2.2) * 10];
    const k = px / 10; // píxeles por unidad de dato
    let d = "";
    for (const p of LAND) {
      if (p.b[2] < box[0] || p.b[0] > box[2] || p.b[3] < box[1] || p.b[1] > box[3]) continue;
      for (const ring of p.r) {
        const pts = clip(ring, box);
        let lx = NaN;
        let ly = NaN;
        let open = false;
        for (let i = 0; i < pts.length; i += 2) {
          const x = (pts[i] - ac * 10) * k;
          const y = -(pts[i + 1] - ar * 10) * k;
          // A poco zoom muchos vértices caen en el mismo píxel: se omiten.
          if (open && Math.abs(x - lx) < 0.75 && Math.abs(y - ly) < 0.75) continue;
          d += `${open ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
          open = true;
          lx = x;
          ly = y;
        }
        if (open) d += "Z";
      }
    }
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ar, ac, px, w, h]);

  // Lugares: más nombres mientras más cerca. Los datos vienen ordenados por importancia.
  const maxRank = px <= 4 ? 1 : px <= 10 ? 3 : px <= 18 ? 5 : px <= 30 ? 8 : 10;
  const labels: { name: string; x: number; y: number }[] = [];
  const minX = (center.col - halfCols) * 10;
  const maxX = (center.col + halfCols) * 10;
  const minY = (center.row - halfRows) * 10;
  const maxY = (center.row + halfRows) * 10;
  for (const [name, x, y, rank] of PLACES) {
    if (rank > maxRank) break;
    if (x < minX || x > maxX || y < minY || y > maxY) continue;
    const sx = w / 2 + (x / 10 - center.col) * px;
    const sy = h / 2 - (y / 10 - center.row) * px;
    // Sin encimar rótulos: gana el lugar más importante.
    if (labels.some((l) => Math.abs(l.x - sx) < 84 && Math.abs(l.y - sy) < 18)) continue;
    labels.push({ name, x: sx, y: sy });
    if (labels.length >= 28) break;
  }

  return (
    <>
      <G transform={`translate(${w / 2 + (ac - center.col) * px} ${h / 2 - (ar - center.row) * px})`}>
        <Path d={land} fill={C.land} fillRule="evenodd" />
      </G>
      {labels.map((l) => (
        <G key={l.name + l.x.toFixed(0)}>
          <Circle cx={l.x} cy={l.y} r={2.5} fill={C.ink} />
          <SvgText x={l.x + 6} y={l.y + 4} fontFamily={F.medium} fontSize={12} fill={C.ink} stroke={C.land} strokeWidth={3} strokeOpacity={0.9} strokeLinejoin="round">
            {l.name}
          </SvgText>
          <SvgText x={l.x + 6} y={l.y + 4} fontFamily={F.medium} fontSize={12} fill={C.ink}>
            {l.name}
          </SvgText>
        </G>
      ))}
    </>
  );
}
