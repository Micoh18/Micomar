// B1 Mapa por zonas + B2 Zona expandida.
// Costas y lugares reales (Natural Earth) con la cuadrícula de 0,1° encima y las zonas que
// tienen hallazgos verificados. No hay imagen satelital ni marcadores, y nunca un punto.
import { router } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { PanResponder, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { G, Line, Rect, Text as SvgText } from "react-native-svg";
import { listFindings } from "@/lib/chain";
import { CELL, decodeLat, decodeLon } from "@/lib/geo";
import type { Finding } from "@/lib/program";
import { SPECIES, speciesById } from "@/lib/species";
import { useLoad } from "@/lib/useLoad";
import { FabRegistrar } from "@/ui/Fab";
import { GeoBase } from "@/ui/GeoBase";
import { fecha, useLang, useT, zona } from "@/ui/i18n";
import { Chip, Hongo, IconButton, LinkText, Row, Rule, Spinner, T, TopBar } from "@/ui/kit";
import { C, F, S } from "@/ui/theme";

// Vista inicial si aún no hay hallazgos: la Araucanía andina.
const HOME = { row: Math.floor((-38.7 + 90) * 10), col: Math.floor((-71.7 + 180) * 10) };
const ZOOMS = [3, 8, 16, 28, 48, 76, 112]; // píxeles por zona de 0,1°

type Zone = { cellId: number; row: number; col: number; cellLatMin: number; cellLonMin: number; findings: Finding[] };

export default function Mapa() {
  const t = useT();
  const [lang] = useLang();
  // Rótulos de la cuadrícula: en inglés punto decimal y W para el oeste; en español y francés coma y O.
  const grado = (v: number, neg: string, pos: string) => `${lang === "en" ? Math.abs(v).toFixed(1) : Math.abs(v).toFixed(1).replace(".", ",")}°${v < 0 ? neg : pos}`;
  const oeste = lang === "en" ? "W" : "O";
  const { data, error, loading, reload } = useLoad(listFindings, []);
  const [species, setSpecies] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(3);
  const [center, setCenter] = useState<{ row: number; col: number } | null>(null);
  const px = ZOOMS[zoom];

  const zones = useMemo(() => {
    const map = new Map<number, Zone>();
    for (const f of data ?? []) {
      if (f.status !== "verified") continue;
      if (species != null && f.speciesId !== species) continue;
      let z = map.get(f.cellId);
      if (!z) {
        z = { cellId: f.cellId, row: f.cellLatMin / CELL, col: f.cellLonMin / CELL, cellLatMin: f.cellLatMin, cellLonMin: f.cellLonMin, findings: [] };
        map.set(f.cellId, z);
      }
      z.findings.push(f);
    }
    return [...map.values()];
  }, [data, species]);

  // Centro: el que eligió la persona al arrastrar; si no, la zona con el hallazgo más reciente.
  const c = center ?? (zones.length ? { row: zones[0].row + 0.5, col: zones[0].col + 0.5 } : { row: HOME.row + 0.5, col: HOME.col + 0.5 });
  const drag = useRef({ row: 0, col: 0, moved: false });
  const live = useRef({ c, px });
  live.current = { c, px };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 6,
        onPanResponderGrant: () => {
          drag.current = { ...live.current.c, moved: false };
        },
        onPanResponderMove: (_, g) => {
          drag.current.moved = true;
          setCenter({ row: drag.current.row + g.dy / live.current.px, col: drag.current.col - g.dx / live.current.px });
        },
      }),
    [],
  );

  const toX = (col: number) => size.w / 2 + (col - c.col) * px;
  const toY = (row: number) => size.h / 2 - (row - c.row) * px; // el norte va arriba

  const cols = size.w ? Math.ceil(size.w / px / 2) + 1 : 0;
  const rows = size.h ? Math.ceil(size.h / px / 2) + 1 : 0;
  const col0 = Math.floor(c.col) - cols;
  const row0 = Math.floor(c.row) - rows;
  // Lejos se dibuja una línea cada 1° o cada 0,5°; cerca, cada zona.
  const step = px >= 16 ? 1 : px >= 8 ? 5 : 10;
  const every = px < 8 ? 50 : px < 16 ? 20 : px < 40 ? 5 : px < 70 ? 2 : 1;
  const zone = zones.find((z) => z.cellId === selected) ?? null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.water }} edges={["top"]}>
      <View style={{ width: "100%", maxWidth: S.maxWidth, alignSelf: "center", flex: 1 }}>
        <TopBar
          large
          title="Micomar"
          right={
            <>
              <IconButton name="refresh" label={t("Actualizar el mapa")} onPress={reload} />
              <IconButton name="person-outline" label={t("Cuenta y ajustes")} onPress={() => router.push("/cuenta")} />
            </>
          }
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: S.margin, paddingBottom: 4, gap: 8 }} accessibilityLabel={t("Filtrar por especie")}>
          <Chip label={t("Todas")} selected={species == null} onPress={() => setSpecies(null)} />
          {SPECIES.map((s) => (
            <Chip key={s.id} label={t(s.name)} selected={species === s.id} onPress={() => setSpecies(species === s.id ? null : s.id)} />
          ))}
        </ScrollView>

        <View style={{ flex: 1, backgroundColor: C.water, borderTopWidth: 2, borderColor: C.ink, overflow: "hidden" }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} {...pan.panHandlers}>
          {size.w > 0 ? (
            <Svg width={size.w} height={size.h} accessibilityLabel={t("Mapa por zonas de 0,1 grados")}>
              <GeoBase center={c} px={px} w={size.w} h={size.h} />
              <G>
                {Array.from({ length: cols * 2 + 2 }, (_, i) => col0 + i).filter((col) => col % step === 0).map((col) => (
                  <Line key={`c${col}`} x1={toX(col)} y1={0} x2={toX(col)} y2={size.h} stroke={C.ink} strokeWidth={1} strokeDasharray="3 6" strokeOpacity={0.3} />
                ))}
                {Array.from({ length: rows * 2 + 2 }, (_, i) => row0 + i).filter((row) => row % step === 0).map((row) => (
                  <Line key={`r${row}`} x1={0} y1={toY(row)} x2={size.w} y2={toY(row)} stroke={C.ink} strokeWidth={1} strokeDasharray="3 6" strokeOpacity={0.3} />
                ))}
                {Array.from({ length: cols * 2 + 2 }, (_, i) => col0 + i)
                  .filter((col) => col % every === 0)
                  .map((col) => {
                    const lon = decodeLon(col * CELL);
                    return (
                      <SvgText key={`lc${col}`} x={toX(col) + 4} y={14} fontFamily={F.medium} fontSize={12} fill={C.ink}>
                        {grado(lon, oeste, "E")}
                      </SvgText>
                    );
                  })}
                {Array.from({ length: rows * 2 + 2 }, (_, i) => row0 + i)
                  .filter((row) => row % every === 0)
                  .map((row) => {
                    const lat = decodeLat(row * CELL);
                    return (
                      <SvgText key={`lr${row}`} x={4} y={toY(row) - 4} fontFamily={F.medium} fontSize={12} fill={C.ink}>
                        {grado(lat, "S", "N")}
                      </SvgText>
                    );
                  })}
                {zones.map((z) => (
                  <Rect key={z.cellId} x={toX(z.col)} y={toY(z.row + 1)} width={px} height={px} fill={C.water} stroke={C.ink} strokeWidth={3} />
                ))}
              </G>
            </Svg>
          ) : null}

          {/* Conteos: objetivos táctiles reales sobre cada zona */}
          {size.w > 0
            ? zones.map((z) => {
                const on = z.cellId === selected;
                const hit = Math.max(px, 48);
                return (
                  <Pressable
                    key={z.cellId}
                    onPress={() => setSelected(on ? null : z.cellId)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      z.findings.length === 1
                        ? t("Zona {zona}: {n} hallazgo verificado", { zona: zona(z.cellLatMin, z.cellLonMin), n: z.findings.length })
                        : t("Zona {zona}: {n} hallazgos verificados", { zona: zona(z.cellLatMin, z.cellLonMin), n: z.findings.length })
                    }
                    style={{ position: "absolute", left: toX(z.col) + px / 2 - hit / 2, top: toY(z.row + 1) + px / 2 - hit / 2, width: hit, height: hit, alignItems: "center", justifyContent: "center" }}
                  >
                    <View style={{ minWidth: 40, height: 28, borderRadius: 14, paddingHorizontal: 10, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: C.ink, backgroundColor: on ? C.ink : C.sun }}>
                      <T v="label" style={on && { color: C.water }}>
                        {z.findings.length}
                      </T>
                    </View>
                  </Pressable>
                );
              })
            : null}

          <View style={{ position: "absolute", left: 12, bottom: 16, gap: 8 }}>
            {[
              { icon: "add" as const, label: t("Acercar"), to: zoom + 1 },
              { icon: "remove" as const, label: t("Alejar"), to: zoom - 1 },
            ].map((b) => (
              <View key={b.icon} style={{ backgroundColor: C.water, borderWidth: 2, borderColor: C.ink, borderRadius: 8 }}>
                <IconButton name={b.icon} label={b.label} onPress={() => setZoom(b.to)} disabled={b.to < 0 || b.to >= ZOOMS.length} />
              </View>
            ))}
          </View>

          {loading && !data ? (
            <View style={{ position: "absolute", top: 24, alignSelf: "center", backgroundColor: C.water, borderWidth: 2, borderColor: C.ink, borderRadius: 4, paddingHorizontal: 16 }}>
              <Spinner label={t("Leyendo el registro público")} />
            </View>
          ) : null}
          {!loading && !error && zones.length === 0 ? (
            <View style={{ position: "absolute", top: 24, left: 24, right: 24, backgroundColor: C.water, borderWidth: 2, borderColor: C.ink, borderRadius: 4, padding: 16 }}>
              <T v="title">{species == null ? t("Todavía no hay zonas con hallazgos verificados") : t("Sin hallazgos verificados de {especie}", { especie: t(speciesById(species).name).toLowerCase() })}</T>
              <T v="bodyS" soft style={{ marginTop: 4 }}>
                {t("Una zona aparece cuando dos validadores confirman la especie de un hallazgo.")}
              </T>
            </View>
          ) : null}
          {error ? (
            <View style={{ position: "absolute", top: 24, left: 24, right: 24, backgroundColor: C.water, borderWidth: 2, borderColor: C.ink, borderRadius: 4, padding: 16 }}>
              <T v="title">{t("No se pudo leer el mapa")}</T>
              <T v="bodyS" soft style={{ marginTop: 4 }}>
                {t(error)}
              </T>
              <LinkText label={t("Volver a intentar")} onPress={reload} />
            </View>
          ) : null}

          {!zone ? <FabRegistrar /> : null}
        </View>

        {zone ? (
          <View style={{ maxHeight: "52%", backgroundColor: C.water, borderWidth: 2, borderBottomWidth: 0, borderColor: C.ink, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -28 }}>
            <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: S.margin, paddingRight: 12, paddingTop: 8 }}>
              <View style={{ flex: 1 }}>
                <T v="title">{t("Zona {zona}", { zona: zona(zone.cellLatMin, zone.cellLonMin) })}</T>
                <T v="bodyS" soft>
                  {zone.findings.length === 1
                    ? t("{n} hallazgo verificado · cuadrado de unos 11 km", { n: zone.findings.length })
                    : t("{n} hallazgos verificados · cuadrado de unos 11 km", { n: zone.findings.length })}
                </T>
              </View>
              <IconButton name="close" label={t("Cerrar la zona")}onPress={() => setSelected(null)} />
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: S.margin, paddingBottom: 16 }}>
              {zone.findings.map((f, i) => {
                const sp = speciesById(f.speciesId);
                return (
                  <View key={f.id.toString()}>
                    {i > 0 ? <Rule /> : null}
                    <Row
                      left={<Hongo speciesId={f.speciesId} size={44} />}
                      title={t(sp.name)}
                      latin={sp.latin}
                      subtitle={t("N.º {id} · {fecha}", { id: f.id, fecha: fecha(f.createdAt) })}
                      onPress={() => router.push(`/hallazgo/${f.id}`)}
                    />
                  </View>
                );
              })}
            </ScrollView>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
