// B5 Solicitud enviada · D8 Punto recibido (descifrado aquí y comprobado contra la huella)
import { PublicKey } from "@solana/web3.js";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Platform, View } from "react-native";
import { getAccessAt, getFindingAt } from "@/lib/chain";
import { decodeLat, decodeLon, pointInCell } from "@/lib/geo";
import { loadEncKey } from "@/lib/mine";
import type { AccessRequest, Finding } from "@/lib/program";
import { openPoint, type Point } from "@/lib/sealed";
import { speciesById } from "@/lib/species";
import { useLoad } from "@/lib/useLoad";
import { fecha, k, punto, useT, zona } from "@/ui/i18n";
import { Capsule, Icon, LinkText, Notice, Screen, Snackbar, Spinner, T, Tag, TopBar } from "@/ui/kit";
import { C } from "@/ui/theme";
import { ZoneLegend, ZoneWindow } from "@/ui/ZoneWindow";

type Opened = { point: Point; matches: boolean } | { failure: string } | null;
type Data = { req: AccessRequest; finding: Finding; opened: Opened };

export default function Punto() {
  const t = useT();
  const { address, enviada } = useLocalSearchParams<{ address: string; enviada?: string }>();
  const [snack, setSnack] = useState(enviada === "1");

  const { data, error, loading, reload } = useLoad<Data | null>(async () => {
    const req = await getAccessAt(new PublicKey(address));
    if (!req) return null;
    const finding = await getFindingAt(req.finding);
    if (!finding) return null;
    let opened: Opened = null;
    if (req.status === "approved") {
      const key = await loadEncKey(address);
      if (!key) opened = { failure: k("La clave para abrir este punto está en el dispositivo desde donde lo pediste.") };
      else {
        try {
          opened = openPoint(req, key, finding.commitment);
        } catch (e) {
          opened = { failure: String((e as Error).message) };
        }
      }
    }
    return { req, finding, opened };
  }, [address]);

  if (loading && !data) return <Screen><TopBar back title={t("Tu solicitud")} /><Spinner /></Screen>;
  if (error || !data) return <Screen><TopBar back title={t("Tu solicitud")} /><Notice title={t("No se pudo leer la solicitud")} body={error ? t(error) : undefined} action={t("Volver a intentar")} onAction={reload} /></Screen>;

  const { req, finding: f, opened } = data;
  const sp = speciesById(f.speciesId);
  const zone = zona(f.cellLatMin, f.cellLonMin);
  const log = <LinkText label={t("Ver el registro público de este hallazgo")} onPress={() => router.push(`/registro/${f.id}`)} />;

  if (req.status === "approved" && opened && "point" in opened) {
    const { point, matches } = opened;
    const lat = decodeLat(point.latE6).toFixed(6);
    const lon = decodeLon(point.lonE6).toFixed(6);
    const openMaps = () =>
      Linking.openURL(Platform.OS === "android" ? `geo:${lat},${lon}?q=${lat},${lon}(${encodeURIComponent(t(sp.name))})` : `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`);
    return (
      <Screen pad={false} footer={matches ? <Capsule kind="outline" label={t("Abrir en una app de mapas")} icon="open-in-new" onPress={openMaps} /> : null}>
        <TopBar back title={t("Punto recibido")} />
        <View style={{ paddingHorizontal: 24 }}>
          <T v="bodyS" soft>
            {t("{especie} · N.º {id}", { especie: t(sp.name), id: f.id.toString() })}
          </T>
          <T v="headline" style={{ marginTop: 4 }} selectable>
            {punto(point.latE6, point.lonE6)}
          </T>
        </View>
        <View style={{ marginTop: 16 }}>
          <ZoneWindow seed={f.cellId} label={t("Punto exacto")} point={matches ? pointInCell(point.latE6, point.lonE6) : undefined} />
        </View>
        <View style={{ paddingHorizontal: 24 }}>
          <ZoneLegend withPoint={matches} pointLabel={t("El punto, solo en tu dispositivo")} />
          <View style={{ backgroundColor: matches ? C.ink : C.water, borderWidth: 2, borderColor: C.ink, borderRadius: 4, padding: 16, marginTop: 20, flexDirection: "row", gap: 12 }}>
            <Icon name={matches ? "verified" : "report-problem"} color={matches ? C.water : C.ink} />
            <View style={{ flex: 1 }}>
              <T v="label" style={{ color: matches ? C.water : C.ink }}>
                {matches ? t("Comprobado contra la huella publicada") : t("Este punto no coincide con la huella publicada")}
              </T>
              <T v="bodyS" style={{ color: matches ? C.water : C.ink, marginTop: 4 }}>
                {matches
                  ? t("Tu dispositivo recalculó la huella con este punto y es la misma que quedó en la cadena al registrar el hallazgo. No tienes que confiar en nadie.")
                  : t("Lo que te enviaron no corresponde al hallazgo registrado. No lo uses.")}
              </T>
            </View>
          </View>
          <T v="bodyS" soft style={{ marginTop: 16 }}>
            {t("Quien lo encontró te lo compartió a ti. Quedó registrado que lo recibiste el {fecha}; cuídalo.", { fecha: fecha(req.resolvedAt) })}
          </T>
          {log}
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          {snack ? <Snackbar text={t("Solicitud enviada")} action={t("Listo")} onAction={() => setSnack(false)} /> : null}
          <Capsule kind="outline" label={t("Volver al mapa")} onPress={() => router.replace("/mapa")} />
        </>
      }
    >
      <TopBar back title={t("Tu solicitud")} />
      <T v="display">
        {req.status === "pending" ? t("Esperando la respuesta") : req.status === "denied" ? t("No compartieron el punto") : t("No se pudo abrir el punto")}
      </T>
      <View style={{ marginTop: 12 }}>
        <Tag kind={req.status === "pending" ? "sun" : "outline"} label={req.status === "pending" ? t("Pendiente") : req.status === "denied" ? t("Rechazada") : t("Compartido")} />
      </View>
      <T style={{ marginTop: 16 }}>
        {req.status === "pending"
          ? t("Pediste el punto del {especie} N.º {id} en la zona {zona}. Quien lo encontró decide; no hay plazo.", { especie: t(sp.name).toLowerCase(), id: f.id, zona: zone })
          : req.status === "denied"
            ? t("Quien encontró el {especie} N.º {id} decidió no compartir el punto. La zona {zona} sigue siendo pública.", { especie: t(sp.name).toLowerCase(), id: f.id, zona: zone })
            : opened && "failure" in opened
              ? t(opened.failure)
              : ""}
      </T>
      <T v="title" style={{ marginTop: 24 }}>
        {t("Tu motivo")}
      </T>
      <T style={{ marginTop: 4 }}>{req.reason}</T>
      <T v="bodyS" soft style={{ marginTop: 8 }}>
        {req.status === "pending"
          ? t("Enviada el {fecha}. Vuelve a esta pantalla desde «Mis hallazgos», en Solicitudes.", { fecha: fecha(req.requestedAt) })
          : t("Enviada el {fecha}. Respondida el {respondida}.", { fecha: fecha(req.requestedAt), respondida: fecha(req.resolvedAt) })}
      </T>
      {log}
    </Screen>
  );
}
