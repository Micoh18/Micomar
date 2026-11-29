// C3 Generando prueba → C4 Registrado · C5 Sin señal, en cola · C6 No se pudo registrar
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Linking, View } from "react-native";
import { useAccount } from "@/lib/account";
import { explorerTx } from "@/lib/config";
import { pointInCell } from "@/lib/geo";
import { loadMine, loadPoint, type LocalFinding } from "@/lib/mine";
import { OfflineError, STEPS, publish, type Step } from "@/lib/register";
import type { Point } from "@/lib/sealed";
import { speciesById } from "@/lib/species";
import { friendly } from "@/lib/useLoad";
import { useT, zona } from "@/ui/i18n";
import { Capsule, Icon, LinkText, Screen, T, TopBar } from "@/ui/kit";
import { C } from "@/ui/theme";
import { ZoneLegend, ZoneWindow } from "@/ui/ZoneWindow";

type Phase = { k: "working"; step: Step } | { k: "done"; item: LocalFinding } | { k: "queued" } | { k: "failed"; message: string } | { k: "missing" };

export default function Publicar() {
  const t = useT();
  const { c } = useLocalSearchParams<{ c: string }>();
  const { account } = useAccount();
  const [phase, setPhase] = useState<Phase>({ k: "working", step: "foto" });
  const [item, setItem] = useState<LocalFinding | null>(null);
  const [point, setPoint] = useState<Point | null>(null);
  const running = useRef(false);

  const run = useCallback(async () => {
    if (!account || running.current) return;
    running.current = true;
    setPhase({ k: "working", step: "foto" });
    try {
      const mine = await loadMine(account.publicKey);
      const it = mine.find((x) => x.commitment === c);
      if (!it) return setPhase({ k: "missing" });
      setItem(it);
      setPoint(await loadPoint(it.commitment));
      if (it.state === "sent") return setPhase({ k: "done", item: it });
      const done = await publish(it, account, (step) => setPhase({ k: "working", step }));
      setPhase({ k: "done", item: done });
    } catch (e) {
      if (e instanceof OfflineError) setPhase({ k: "queued" });
      else setPhase({ k: "failed", message: friendly(e) });
    } finally {
      running.current = false;
    }
  }, [account, c]);

  useEffect(() => {
    run();
  }, [run]);

  const sp = item ? speciesById(item.speciesId) : null;
  const zone = item ? zona(item.cellLatMin, item.cellLonMin) : "";
  const home = () => router.replace("/hallazgos");

  if (phase.k === "working") {
    const at = STEPS.findIndex((s) => s.key === phase.step);
    return (
      <Screen>
        <View style={{ height: 64 }} />
        <T v="display">{t("Registrando tu hallazgo")}</T>
        <T soft style={{ marginTop: 12 }}>
          {t("No cierres la app. Suele tardar menos de un minuto.")}
        </T>
        <View style={{ marginTop: 32, gap: 20 }} accessibilityLiveRegion="polite">
          {STEPS.map((s, i) => (
            // Los pasos que faltan bajan a tinta suave y trazo punteado: se leen al sol y no dependen de la opacidad.
            <View key={s.key} style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderStyle: i > at ? "dashed" : "solid", borderColor: C.ink, backgroundColor: i < at ? C.ink : C.water, alignItems: "center", justifyContent: "center" }}>
                {i < at ? <Icon name="check" size={16} color={C.water} /> : i === at ? <ActivityIndicator size="small" color={C.ink} /> : null}
              </View>
              <T v={i === at ? "label" : "body"} soft={i > at} style={{ flex: 1 }}>
                {t(s.label)}
              </T>
            </View>
          ))}
        </View>
      </Screen>
    );
  }

  if (phase.k === "done") {
    return (
      <Screen
        pad={false}
        footer={
          <>
            <Capsule label={t("Ver mis hallazgos")} onPress={home} />
            {phase.item.signature ? <LinkText label={t("Ver la transacción en el explorador")} onPress={() => Linking.openURL(explorerTx(phase.item.signature!))} /> : null}
          </>
        }
      >
        <View style={{ paddingHorizontal: 24, paddingTop: 32 }}>
          <T v="display">{t("{especie} registrado", { especie: sp ? t(sp.name) : "" })}</T>
          <T soft style={{ marginTop: 8 }}>
            {t("Ahora lo revisan dos validadores. El estado aparece en «Mis hallazgos».")}
          </T>
        </View>
        <View style={{ marginTop: 20 }}>
          <ZoneWindow seed={item ? item.cellLatMin + item.cellLonMin : 1} point={point ? pointInCell(point.latE6, point.lonE6) : undefined} />
        </View>
        <View style={{ paddingHorizontal: 24 }}>
          <ZoneLegend withPoint={!!point} />
          <T v="title" style={{ marginTop: 24 }}>
            {t("Quedó público")}
          </T>
          <T style={{ marginTop: 4 }}>{t("La zona {zona}, la especie propuesta, la foto y la prueba de que el hallazgo está dentro de la zona.", { zona: zone })}</T>
          <T v="title" style={{ marginTop: 16 }}>
            {t("Quedó solo en este dispositivo")}
          </T>
          <T style={{ marginTop: 4 }}>{t("El punto exacto. Nadie más lo tiene, tampoco Micomar. Si alguien lo pide, tú decides.")}</T>
        </View>
      </Screen>
    );
  }

  if (phase.k === "queued") {
    return (
      <Screen footer={<><Capsule label={t("Volver a intentar")} onPress={run} /><Capsule kind="outline" label={t("Dejarlo en cola")} onPress={home} /></>}>
        <TopBar close title="" />
        <Icon name="cloud-off" size={40} />
        <T v="display" style={{ marginTop: 16 }}>
          {t("Sin señal. Quedó guardado.")}
        </T>
        <T style={{ marginTop: 12 }}>
          {t("Tu {especie} está en la cola de este dispositivo, con su foto y su punto. Se publica cuando vuelvas a tener conexión y abras «Mis hallazgos».", { especie: sp ? t(sp.name).toLowerCase() : "" })}
        </T>
        <T v="bodyS" soft style={{ marginTop: 12 }}>
          {t("Nada se envió todavía: ni la zona ni la foto.")}
        </T>
      </Screen>
    );
  }

  if (phase.k === "failed") {
    return (
      <Screen footer={<><Capsule label={t("Volver a intentar")} onPress={run} /><Capsule kind="outline" label={t("Guardar y salir")} onPress={home} /></>}>
        <TopBar close title="" />
        <Icon name="error-outline" size={40} />
        <T v="display" style={{ marginTop: 16 }}>
          {t("No se pudo registrar")}
        </T>
        <T style={{ marginTop: 12 }}>{t(phase.message)}</T>
        <T v="bodyS" soft style={{ marginTop: 12 }}>
          {t("No perdiste nada: la foto y el punto siguen guardados en este dispositivo y puedes reintentar desde «Mis hallazgos».")}
        </T>
      </Screen>
    );
  }

  return (
    <Screen footer={<Capsule label={t("Ir a mis hallazgos")} onPress={home} />}>
      <TopBar close title="" />
      <T v="display">{t("Este registro no está en este teléfono")}</T>
      <T style={{ marginTop: 12 }}>{t("Puede que se haya creado en otro dispositivo o que los datos se hayan borrado.")}</T>
    </Screen>
  );
}
