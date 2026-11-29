// D1 Registros · D2 Colección · D3 Solicitudes
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { shortKey, useAccount } from "@/lib/account";
import { listAccessAll, listBadges, listFindingsBy, sendSponsored } from "@/lib/chain";
import { SPONSOR } from "@/lib/config";
import { loadMine, type LocalFinding } from "@/lib/mine";
import { ixClaimBadge, type AccessRequest, type Badge, type Finding } from "@/lib/program";
import { SPECIES, speciesById } from "@/lib/species";
import { useLoad } from "@/lib/useLoad";
import { toHex } from "@/lib/zk";
import { FabRegistrar } from "@/ui/Fab";
import { fecha, k, locale, useT, zona } from "@/ui/i18n";
import { Hongo, IconButton, Notice, Row, Rule, Spinner, T, Tag, TopBar } from "@/ui/kit";
import { StatusTag } from "@/ui/status";
import { C, S } from "@/ui/theme";

type Tab = "registros" | "coleccion" | "solicitudes";
type Data = {
  chain: Finding[];
  local: LocalFinding[]; // en cola o con error: todavía no están en la cadena
  badges: Badge[];
  received: { req: AccessRequest; finding: Finding }[];
  sent: AccessRequest[];
};

const ACCESS_LABEL = { pending: k("Pendiente"), approved: k("Compartido"), denied: k("Rechazada") } as const;

// Fondo irregular de la insignia (lo irregular es naturaleza; lo exacto, la zona).
const BLOB = "M48 6 C66 2 88 12 92 34 C97 56 90 82 66 90 C44 97 16 92 8 68 C1 46 10 18 30 9 C36 6 42 7 48 6 Z";

export default function Hallazgos() {
  const t = useT();
  const { account } = useAccount();
  const [tab, setTab] = useState<Tab>("registros");

  const { data, error, loading, reload } = useLoad<Data | null>(async () => {
    if (!account) return null;
    const me = account.publicKey;
    const [chain, mine, access] = await Promise.all([listFindingsBy(me), loadMine(me), listAccessAll()]);
    let badges = await listBadges(me);

    // La insignia la reclama la app por el hallador: una por especie verificada.
    const missing = new Map<number, Finding>();
    for (const f of chain) if (f.status === "verified" && !badges.some((b) => b.speciesId === f.speciesId)) missing.set(f.speciesId, f);
    if (missing.size) {
      await Promise.allSettled(
        [...missing.values()].map((f) => sendSponsored([ixClaimBadge({ finding: f.address, finder: me, speciesId: f.speciesId, payer: SPONSOR })], null, 60_000)),
      );
      badges = await listBadges(me);
    }

    const onChain = new Set(chain.map((f) => toHex(f.commitment)));
    const byAddress = new Map(chain.map((f) => [f.address.toBase58(), f]));
    return {
      chain,
      local: mine.filter((m) => !onChain.has(m.commitment)),
      badges,
      received: access
        .filter((r) => byAddress.has(r.finding.toBase58()))
        .map((req) => ({ req, finding: byAddress.get(req.finding.toBase58())! }))
        .sort((a, b) => b.req.requestedAt - a.req.requestedAt),
      sent: access.filter((r) => r.researcher.equals(me)).sort((a, b) => b.requestedAt - a.requestedAt),
    };
  }, [account?.publicKey.toBase58()]);

  const pendingReceived = data?.received.filter((r) => r.req.status === "pending").length ?? 0;
  const tabs: { key: Tab; label: string }[] = [
    { key: "registros", label: t("Registros") },
    { key: "coleccion", label: t("Colección") },
    { key: "solicitudes", label: pendingReceived ? t("Solicitudes ({n})", { n: pendingReceived }) : t("Solicitudes") },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.water }} edges={["top"]}>
      <View style={{ width: "100%", maxWidth: S.maxWidth, alignSelf: "center", flex: 1 }}>
        <TopBar
          large
          title={t("Mis hallazgos")}
          right={
            <>
              <IconButton name="refresh" label={t("Actualizar")} onPress={reload} />
              <IconButton name="person-outline" label={t("Cuenta y ajustes")} onPress={() => router.push("/cuenta")} />
            </>
          }
        />
        <View style={{ flexDirection: "row", borderBottomWidth: 1, borderColor: C.ink }} accessibilityRole="tablist">
          {tabs.map((tb) => (
            <Pressable
              key={tb.key}
              onPress={() => setTab(tb.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === tb.key }}
              android_ripple={{ color: "rgba(44,46,42,0.14)" }}
              style={({ pressed }) => ({ flex: 1, minHeight: 48, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}
            >
              {/* La pestaña activa se distingue por el indicador y por la tinta plena, no solo por color. */}
              <T v="label" soft={tab !== tb.key} numberOfLines={1}>
                {tb.label}
              </T>
              {tab === tb.key ?<View style={{ position: "absolute", bottom: 0, left: 16, right: 16, height: 3, backgroundColor: C.ink }} /> : null}
            </Pressable>
          ))}
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: S.margin, paddingBottom: 96 }}>
          {loading && !data ? <Spinner label={t("Leyendo tus hallazgos")} /> : null}
          {error ? <Notice title={t("No se pudieron leer tus hallazgos")} body={t(error)} action={t("Volver a intentar")} onAction={reload} /> : null}

          {data && tab === "registros" ? (
            data.chain.length + data.local.length === 0 ? (
              <Notice title={t("Aún no registras hallazgos")} body={t("Cuando encuentres un hongo, toca «Registrar»: se publica la zona y el punto se queda en tu teléfono.")} />
            ) : (
              <>
                {data.local.map((m) => {
                  const sp = speciesById(m.speciesId);
                  return (
                    <View key={m.commitment}>
                      <Row
                        left={<Hongo speciesId={m.speciesId} size={48} />}
                        title={t(sp.name)}
                        latin={sp.latin}
                        subtitle={t("Zona {zona} · {fecha}", { zona: zona(m.cellLatMin, m.cellLonMin), fecha: new Date(m.createdAt).toLocaleDateString(locale(), { day: "numeric", month: "short" }) })}
                        below={m.state === "failed" ? <Tag kind="outline" icon="error-outline" label={t("No se publicó")} /> : <Tag kind="sun" icon="cloud-off" label={t("En cola")} />}
                        onPress={() => router.push(`/registrar/publicar?c=${m.commitment}`)}
                      />
                      <Rule />
                    </View>
                  );
                })}
                {data.chain.map((f, i) => {
                  const sp = speciesById(f.speciesId);
                  return (
                    <View key={f.id.toString()}>
                      {i > 0 ? <Rule /> : null}
                      <Row
                        left={<Hongo speciesId={f.speciesId} size={48} />}
                        title={t(sp.name)}
                        latin={sp.latin}
                        subtitle={t("N.º {id} · Zona {zona} · {fecha}", { id: f.id, zona: zona(f.cellLatMin, f.cellLonMin), fecha: fecha(f.createdAt) })}
                        below={<StatusTag finding={f} />}
                        onPress={() => router.push(`/hallazgo/${f.id}`)}
                      />
                    </View>
                  );
                })}
              </>
            )
          ) : null}

          {data && tab === "coleccion" ? (
            <>
              <T soft style={{ marginTop: 16 }}>
                {t("{a} de {b} especies. Una insignia se gana cuando dos validadores confirman tu hallazgo; no se vende ni se regala.", { a: data.badges.length, b: SPECIES.length })}
              </T>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 8 }}>
                {SPECIES.map((s) => {
                  const earned = data.badges.some((b) => b.speciesId === s.id);
                  return (
                    <Pressable
                      key={s.id}
                      disabled={!earned}
                      onPress={() => router.push(`/insignia/${s.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={earned ? t("{especie}: insignia ganada", { especie: t(s.name) }) : t("{especie}: aún sin insignia", { especie: t(s.name) })}
                      accessibilityState={{ disabled: !earned }}
                      style={{ width: "33.33%", alignItems: "center", paddingVertical: 12 }}
                    >
                      <View style={{ width: 96, height: 96, alignItems: "center", justifyContent: "center", opacity: earned ? 1 : 0.45 }}>
                        <Svg width={96} height={96} viewBox="0 0 100 100" style={{ position: "absolute" }}>
                          <Path d={BLOB} fill={earned ? C.land : C.water} stroke={C.ink} strokeWidth={2} strokeDasharray={earned ? undefined : "4 5"} />
                        </Svg>
                        <Hongo speciesId={s.id} size={64} />
                      </View>
                      <T v="labelS" style={{ marginTop: 4, textAlign: "center" }}>
                        {t(s.name)}
                      </T>
                      <T v="labelS" soft>
                        {earned ? t("Ganada") : t("Sin ganar")}
                      </T>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          {data && tab === "solicitudes" ? (
            <>
              <T v="title" style={{ marginTop: 24 }}>
                {t("Recibidas")}
              </T>
              {data.received.length === 0 ? (
                <T soft style={{ marginTop: 4, marginBottom: 8 }}>
                  {t("Nadie ha pedido el punto de tus hallazgos.")}
                </T>
              ) : (
                data.received.map(({ req, finding }, i) => (
                  <View key={req.address.toBase58()}>
                    {i > 0 ? <Rule /> : null}
                    <Row
                      title={t("{especie} · N.º {id}", { especie: t(speciesById(finding.speciesId).name), id: finding.id })}
                      subtitle={t("Pide {cuenta} · {fecha}", { cuenta: shortKey(req.researcher), fecha: fecha(req.requestedAt) })}
                      right={<Tag kind={req.status === "pending" ? "sun" : req.status === "approved" ? "ink" : "outline"} label={req.status === "pending" ? t("Por decidir") : t(ACCESS_LABEL[req.status])} />}
                      onPress={() => router.push(`/solicitud/${req.address.toBase58()}`)}
                    />
                  </View>
                ))
              )}
              <T v="title" style={{ marginTop: 32 }}>
                {t("Enviadas")}
              </T>
              {data.sent.length === 0 ? (
                <T soft style={{ marginTop: 4 }}>
                  {t("No has pedido el punto de ningún hallazgo.")}
                </T>
              ) : (
                data.sent.map((req, i) => (
                  <View key={req.address.toBase58()}>
                    {i > 0 ? <Rule /> : null}
                    <Row
                      title={t("Hallazgo de {cuenta}", { cuenta: shortKey(req.finding) })}
                      subtitle={t("Pedido el {fecha}", { fecha: fecha(req.requestedAt) })}
                      right={<Tag kind={req.status === "pending" ? "sun" : req.status === "approved" ? "ink" : "outline"} label={req.status === "approved" ? t("Punto recibido") : t(ACCESS_LABEL[req.status])} />}
                      onPress={() => router.push(`/punto/${req.address.toBase58()}`)}
                    />
                  </View>
                ))
              )}
            </>
          ) : null}
        </ScrollView>
        <FabRegistrar />
      </View>
    </SafeAreaView>
  );
}
