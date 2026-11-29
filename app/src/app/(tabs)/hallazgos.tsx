// D1 Registros · D2 Colección · D3 Solicitudes
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { shortKey, useAccount } from "@/lib/account";
import { listAccessAll, listBadges, listFindingsBy, sendSponsored } from "@/lib/chain";
import { SPONSOR } from "@/lib/config";
import { cellLabel } from "@/lib/geo";
import { loadMine, type LocalFinding } from "@/lib/mine";
import { ixClaimBadge, type AccessRequest, type Badge, type Finding } from "@/lib/program";
import { SPECIES, speciesById } from "@/lib/species";
import { fecha, useLoad } from "@/lib/useLoad";
import { toHex } from "@/lib/zk";
import { FabRegistrar } from "@/ui/Fab";
import { Hongo, IconButton, Notice, Row, Rule, Spinner, T, Tag } from "@/ui/kit";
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

const ACCESS_LABEL = { pending: "Pendiente", approved: "Compartido", denied: "Rechazada" } as const;

// Fondo irregular de la insignia (lo irregular es naturaleza; lo exacto, la zona).
const BLOB = "M48 6 C66 2 88 12 92 34 C97 56 90 82 66 90 C44 97 16 92 8 68 C1 46 10 18 30 9 C36 6 42 7 48 6 Z";

export default function Hallazgos() {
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
    { key: "registros", label: "Registros" },
    { key: "coleccion", label: "Colección" },
    { key: "solicitudes", label: pendingReceived ? `Solicitudes (${pendingReceived})` : "Solicitudes" },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.water }} edges={["top"]}>
      <View style={{ width: "100%", maxWidth: S.maxWidth, alignSelf: "center", flex: 1 }}>
        <View style={{ height: 64, flexDirection: "row", alignItems: "center", paddingLeft: S.margin, paddingRight: 12 }}>
          <T v="headline" style={{ flex: 1 }} accessibilityRole="header">
            Mis hallazgos
          </T>
          <IconButton name="refresh" label="Actualizar" onPress={reload} />
          <IconButton name="person-outline" label="Cuenta y ajustes" onPress={() => router.push("/cuenta")} />
        </View>
        <View style={{ flexDirection: "row", borderBottomWidth: 1, borderColor: C.ink }} accessibilityRole="tablist">
          {tabs.map((t) => (
            <Pressable key={t.key} onPress={() => setTab(t.key)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.key }} style={{ flex: 1, height: 48, alignItems: "center", justifyContent: "center" }}>
              <T v="label">{t.label}</T>
              {tab === t.key ? <View style={{ position: "absolute", bottom: 0, left: 16, right: 16, height: 3, backgroundColor: C.ink }} /> : null}
            </Pressable>
          ))}
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: S.margin, paddingBottom: 96 }}>
          {loading && !data ? <Spinner label="Leyendo tus hallazgos" /> : null}
          {error ? <Notice title="No se pudieron leer tus hallazgos" body={error} action="Volver a intentar" onAction={reload} /> : null}

          {data && tab === "registros" ? (
            data.chain.length + data.local.length === 0 ? (
              <Notice title="Aún no registras hallazgos" body="Cuando encuentres un hongo, toca «Registrar»: se publica la zona y el punto se queda en tu teléfono." />
            ) : (
              <>
                {data.local.map((m) => {
                  const sp = speciesById(m.speciesId);
                  return (
                    <View key={m.commitment}>
                      <Row
                        left={<Hongo speciesId={m.speciesId} size={48} />}
                        title={sp.name}
                        latin={sp.latin}
                        subtitle={`Zona ${cellLabel(m.cellLatMin, m.cellLonMin)} · ${new Date(m.createdAt).toLocaleDateString("es-CL", { day: "numeric", month: "short" })}`}
                        right={m.state === "failed" ? <Tag kind="outline" icon="error-outline" label="No se publicó" /> : <Tag kind="sun" icon="cloud-off" label="En cola" />}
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
                        title={sp.name}
                        latin={sp.latin}
                        subtitle={`N.º ${f.id} · Zona ${cellLabel(f.cellLatMin, f.cellLonMin)} · ${fecha(f.createdAt)}`}
                        right={<StatusTag finding={f} />}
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
                {data.badges.length} de {SPECIES.length} especies. Una insignia se gana cuando dos validadores confirman tu hallazgo; no se vende ni se regala.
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
                      accessibilityLabel={`${s.name}: ${earned ? "insignia ganada" : "aún sin insignia"}`}
                      style={{ width: "33.33%", alignItems: "center", paddingVertical: 12 }}
                    >
                      <View style={{ width: 96, height: 96, alignItems: "center", justifyContent: "center", opacity: earned ? 1 : 0.45 }}>
                        <Svg width={96} height={96} viewBox="0 0 100 100" style={{ position: "absolute" }}>
                          <Path d={BLOB} fill={earned ? C.land : C.water} stroke={C.ink} strokeWidth={2} strokeDasharray={earned ? undefined : "4 5"} />
                        </Svg>
                        <Hongo speciesId={s.id} size={64} />
                      </View>
                      <T v="labelS" style={{ marginTop: 4, textAlign: "center" }}>
                        {s.name}
                      </T>
                      <T v="labelS" soft>
                        {earned ? "Ganada" : "Sin ganar"}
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
                Recibidas
              </T>
              {data.received.length === 0 ? (
                <T soft style={{ marginTop: 4, marginBottom: 8 }}>
                  Nadie ha pedido el punto de tus hallazgos.
                </T>
              ) : (
                data.received.map(({ req, finding }, i) => (
                  <View key={req.address.toBase58()}>
                    {i > 0 ? <Rule /> : null}
                    <Row
                      title={`${speciesById(finding.speciesId).name} · N.º ${finding.id}`}
                      subtitle={`Pide ${shortKey(req.researcher)} · ${fecha(req.requestedAt)}`}
                      right={<Tag kind={req.status === "pending" ? "sun" : req.status === "approved" ? "ink" : "outline"} label={req.status === "pending" ? "Por decidir" : ACCESS_LABEL[req.status]} />}
                      onPress={() => router.push(`/solicitud/${req.address.toBase58()}`)}
                    />
                  </View>
                ))
              )}
              <T v="title" style={{ marginTop: 24 }}>
                Enviadas
              </T>
              {data.sent.length === 0 ? (
                <T soft style={{ marginTop: 4 }}>
                  No has pedido el punto de ningún hallazgo.
                </T>
              ) : (
                data.sent.map((req, i) => (
                  <View key={req.address.toBase58()}>
                    {i > 0 ? <Rule /> : null}
                    <Row
                      title={`Hallazgo de ${shortKey(req.finding)}`}
                      subtitle={`Pedido el ${fecha(req.requestedAt)}`}
                      right={<Tag kind={req.status === "pending" ? "sun" : req.status === "approved" ? "ink" : "outline"} label={req.status === "approved" ? "Punto recibido" : ACCESS_LABEL[req.status]} />}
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
