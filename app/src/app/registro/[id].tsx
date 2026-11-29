// D6 Registro público: línea de tiempo del hallazgo, leída de las cuentas del programa
import { useLocalSearchParams } from "expo-router";
import { Linking, View } from "react-native";
import { shortKey } from "@/lib/account";
import { getFinding, listAccessForFinding, listValidations } from "@/lib/chain";
import { explorerAddress } from "@/lib/config";
import { speciesById } from "@/lib/species";
import { useLoad } from "@/lib/useLoad";
import { locale, translate, useLang, useT, zona } from "@/ui/i18n";
import { Icon, LinkText, Notice, Screen, Spinner, T, TopBar, type IconName } from "@/ui/kit";
import { C } from "@/ui/theme";

type Event = { at: number; icon: IconName; title: string; detail?: string };

const cuando = (unix: number) => new Date(unix * 1000).toLocaleString(locale(), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function Registro() {
  const t = useT();
  const [lang] = useLang();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload } = useLoad(async () => {
    const f = await getFinding(BigInt(id));
    if (!f) return null;
    const [votes, access] = await Promise.all([listValidations(f.address), listAccessForFinding(f.address)]);
    const sp = speciesById(f.speciesId);
    const events: Event[] = [
      { at: f.createdAt, icon: "add-location-alt", title: translate("{cuenta} registró {especie}", { cuenta: shortKey(f.finder), especie: translate(sp.name).toLowerCase() }), detail: translate("Zona {zona}, con prueba de que el hallazgo está dentro", { zona: zona(f.cellLatMin, f.cellLonMin) }) },
    ];
    for (const v of votes) events.push({ at: v.at, icon: v.approve ? "check" : "close", title: v.approve ? translate("Validador {cuenta} confirmó la especie", { cuenta: shortKey(v.validator) }) : translate("Validador {cuenta} rechazó la especie", { cuenta: shortKey(v.validator) }) });
    for (const r of access) {
      events.push({ at: r.requestedAt, icon: "mail-outline", title: translate("{cuenta} pidió el punto exacto", { cuenta: shortKey(r.researcher) }), detail: r.reason });
      if (r.status !== "pending")
        events.push({
          at: r.resolvedAt,
          icon: r.status === "approved" ? "lock-open" : "block",
          title: r.status === "approved" ? translate("Se compartió el punto, cifrado, con {cuenta}", { cuenta: shortKey(r.researcher) }) : translate("Se rechazó la solicitud de {cuenta}", { cuenta: shortKey(r.researcher) }),
        });
    }
    events.sort((a, b) => a.at - b.at);
    return { f, events };
  }, [id, lang]);

  if (loading && !data) return <Screen><TopBar back title={t("Registro público")} /><Spinner /></Screen>;
  if (error || !data) return <Screen><TopBar back title={t("Registro público")} /><Notice title={t("No se pudo leer el registro")} body={error ? t(error) : undefined} action={t("Volver a intentar")} onAction={reload} /></Screen>;

  return (
    <Screen>
      <TopBar back title={t("Registro público")} />
      <T v="display">
        {t("{especie} · N.º {numero}", { especie: t(speciesById(data.f.speciesId).name), numero: data.f.id.toString() })}
      </T>
      <T soft style={{ marginTop: 8 }}>
        {t("Todo lo que pasó con este hallazgo, en orden. Lo guarda la red de Solana: nadie puede borrarlo ni cambiarlo, tampoco Micomar.")}
      </T>
      <View style={{ marginTop: 24 }}>
        {data.events.map((e, i) => (
          <View key={i} style={{ flexDirection: "row", gap: 16 }}>
            <View style={{ alignItems: "center" }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: C.ink, alignItems: "center", justifyContent: "center", backgroundColor: C.water }}>
                <Icon name={e.icon} size={16} />
              </View>
              {i < data.events.length - 1 ? <View style={{ width: 2, flex: 1, backgroundColor: C.ink }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: 24 }}>
              <T v="label">{e.title}</T>
              {e.detail ? <T v="bodyS">{e.detail}</T> : null}
              <T v="bodyS" soft>
                {cuando(e.at)}
              </T>
            </View>
          </View>
        ))}
      </View>
      <LinkText label={t("Ver la cuenta del hallazgo en el explorador de Solana")} onPress={() => Linking.openURL(explorerAddress(data.f.address.toBase58()))} />
    </Screen>
  );
}
