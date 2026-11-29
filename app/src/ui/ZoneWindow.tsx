// La firma del sistema: la zona publicada es un cuadrado exacto recortado en una franja
// de bosque de borde irregular. El punto exacto (coral) solo se dibuja donde existe.
import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { useT } from "@/ui/i18n";
import { T } from "./kit";
import { C } from "./theme";

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Franja de tierra a todo el ancho con costa de muchos lóbulos, generada desde una semilla. */
export function coastPath(w: number, h: number, seed: number) {
  const r = rng(seed);
  const lobes = Math.max(6, Math.round(w / 56));
  const step = w / lobes;
  let d = `M -8 ${14 + r() * 8}`;
  for (let i = 0; i < lobes; i++) {
    const x = (i + 1) * step;
    d += ` Q ${x - step / 2} ${r() * 22 - 4} ${i === lobes - 1 ? w + 8 : x} ${10 + r() * 14}`;
  }
  d += ` L ${w + 8} ${h - 14 - r() * 8}`;
  for (let i = lobes - 1; i >= 0; i--) {
    const x = i * step;
    d += ` Q ${x + step / 2} ${h - r() * 22 + 4} ${i === 0 ? -8 : x} ${h - 10 - r() * 14}`;
  }
  return d + " Z";
}

export function ZoneWindow({
  seed,
  label,
  point,
  height = 248,
  square = 160,
}: {
  seed: number;
  label?: string;
  /** Posición del punto dentro de la zona (0 a 1). Solo en el teléfono de quien lo tiene. */
  point?: { x: number; y: number };
  height?: number;
  square?: number;
}) {
  const t = useT();
  const [w, setW] = useState(0);
  const x0 = (w - square) / 2;
  const y0 = (height - square) / 2;
  const text = label ?? t("Zona publicada");
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height, width: "100%" }} accessible accessibilityLabel={point ? t("{etiqueta}. Tu punto exacto se muestra solo aquí.", { etiqueta: text }) : t("{etiqueta}: un cuadrado de unos 11 kilómetros. El punto exacto no se muestra.", { etiqueta: text })}>
      {w > 0 ? (
        <>
          <Svg width={w} height={height}>
            <Path d={coastPath(w, height, seed)} fill={C.land} />
            <Line x1={x0} y1={0} x2={x0} y2={height} stroke={C.ink} strokeWidth={1} strokeDasharray="3 5" strokeOpacity={0.35} />
            <Line x1={x0 + square} y1={0} x2={x0 + square} y2={height} stroke={C.ink} strokeWidth={1} strokeDasharray="3 5" strokeOpacity={0.35} />
            <Line x1={0} y1={y0} x2={w} y2={y0} stroke={C.ink} strokeWidth={1} strokeDasharray="3 5" strokeOpacity={0.35} />
            <Line x1={0} y1={y0 + square} x2={w} y2={y0 + square} stroke={C.ink} strokeWidth={1} strokeDasharray="3 5" strokeOpacity={0.35} />
            <Rect x={x0} y={y0} width={square} height={square} fill={C.water} stroke={C.ink} strokeWidth={3} />
            {point ? (
              <>
                <Circle cx={x0 + point.x * square} cy={y0 + point.y * square} r={18} fill={C.coral} fillOpacity={0.32} />
                <Circle cx={x0 + point.x * square} cy={y0 + point.y * square} r={8} fill={C.coral} stroke={C.ink} strokeWidth={2} />
              </>
            ) : null}
          </Svg>
          <View style={{ position: "absolute", left: x0 + square - 28, top: y0 - 14, backgroundColor: C.sun, borderWidth: 1.5, borderColor: C.ink, borderRadius: 14, height: 28, paddingHorizontal: 12, justifyContent: "center" }}>
            <T v="labelS">{text}</T>
          </View>
        </>
      ) : null}
    </View>
  );
}

/** Leyenda que empareja las formas, para que la diferencia no dependa del color. */
export function ZoneLegend({ withPoint, pointLabel }: { withPoint?: boolean; pointLabel?: string }) {
  const t = useT();
  const pointText = pointLabel ?? t("Tu punto, solo aquí");
  return (
    <View style={{ flexDirection: "row", gap: 20, flexWrap: "wrap", marginTop: 12 }}>
      {withPoint ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: C.coral, borderWidth: 2, borderColor: C.ink }} />
          <T v="bodyS">{pointText}</T>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 16, height: 16, backgroundColor: C.water, borderWidth: 2, borderColor: C.ink }} />
        <T v="bodyS">{t("Zona pública, unos 11 km")}</T>
      </View>
    </View>
  );
}
