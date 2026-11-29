// D4 Tu hallazgo · solicitud (decidir) · D5 Punto compartido
import { PublicKey } from "@solana/web3.js";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { shortKey, useAccount } from "@/lib/account";
import { getAccessAt, getFindingAt, sendSponsored } from "@/lib/chain";
import { pointInCell } from "@/lib/geo";
import { loadPoint } from "@/lib/mine";
import { ixResolveAccess, type AccessRequest, type Finding } from "@/lib/program";
import { sealPoint, type Point } from "@/lib/sealed";
import { speciesById } from "@/lib/species";
import { friendly, useLoad } from "@/lib/useLoad";
import { toHex } from "@/lib/zk";
import { fecha, k, useT, zona } from "@/ui/i18n";
import { Capsule, LinkText, Notice, Problem, Screen, Spinner, T, Tag, TopBar } from "@/ui/kit";
import { ZoneLegend, ZoneWindow } from "@/ui/ZoneWindow";

type Data = { req: AccessRequest; finding: Finding; point: Point | null };

export default function Solicitud() {
  const t = useT();
  const { address } = useLocalSearchParams<{ address: string }>();
  const { account } = useAccount();
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const { data, error, loading, reload } = useLoad<Data | null>(async () => {
    const req = await getAccessAt(new PublicKey(address));
    if (!req) return null;
    const finding = await getFindingAt(req.finding);
    if (!finding) return null;
    return { req, finding, point: await loadPoint(toHex(finding.commitment)) };
  }, [address]);

  if (loading && !data) return <Screen><TopBar back title={t("Solicitud")} /><Spinner /></Screen>;
  if (error || !data) return <Screen><TopBar back title={t("Solicitud")} /><Notice title={t("No se pudo leer la solicitud")} body={error ? t(error) : undefined} action={t("Volver a intentar")} onAction={reload} /></Screen>;

  const { req, finding: f, point } = data;
  const sp = speciesById(f.speciesId);
  const mine = !!account && f.finder.equals(account.publicKey);

  const decide = async (approve: boolean) => {
    if (!account) return;
    setBusy(approve ? "yes" : "no");
    setProblem(null);
    try {
      let sealed: { ephPubkey: Uint8Array; nonce: Uint8Array; ciphertext: Uint8Array } = { ephPubkey: new Uint8Array(32), nonce: new Uint8Array(24), ciphertext: new Uint8Array(0) };
      if (approve) {
        if (!point) throw new Error(k("El punto de este hallazgo no está en este dispositivo, así que desde aquí no se puede compartir."));
        sealed = sealPoint(point, req.encPubkey);
      }
      await sendSponsored([ixResolveAccess({ finding: f.address, researcher: req.researcher, finder: account.publicKey, approve, ...sealed })], account, 100_000);
      await reload();
    } catch (e) {
      setProblem(friendly(e));
    } finally {
      setBusy(null);
    }
  };

  const decided = req.status !== "pending";
  return (
    <Screen
      pad={false}
      footer={
        mine && !decided ? (
          <>
            <Capsule kind="private" label={t("Compartir solo con esta cuenta")} icon="lock-open" onPress={() => decide(true)} busy={busy === "yes"} disabled={busy != null || !point} />
            <Capsule kind="outline" label={t("Rechazar")} icon="close" onPress={() => decide(false)} busy={busy === "no"} disabled={busy != null} />
          </>
        ) : (
          <Capsule kind="outline" label={t("Volver a mis hallazgos")} onPress={() => router.replace("/hallazgos")} />
        )
      }
    >
      <TopBar back title={t("{especie} · N.º {id}", { especie: t(sp.name), id: f.id })} />
      <View style={{ paddingHorizontal: 24 }}>
        <T v="display">{!decided ? t("Piden el punto exacto") : req.status === "approved" ? t("Punto compartido") : t("Solicitud rechazada")}</T>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <Tag kind={!decided ? "sun" : req.status === "approved" ? "ink" : "outline"} label={!decided ? t("Por decidir") : req.status === "approved" ? t("Compartido") : t("Rechazada")} />
          <Tag label={t("Cuenta {cuenta}", { cuenta: shortKey(req.researcher) })} />
        </View>
        <T v="title" style={{ marginTop: 20 }}>
          {t("Motivo")}
        </T>
        <T style={{ marginTop: 4 }}>{req.reason}</T>
        <T v="bodyS" soft style={{ marginTop: 4 }}>
          {decided
            ? t("Pedido el {fecha} · respondido el {respondido}", { fecha: fecha(req.requestedAt), respondido: fecha(req.resolvedAt) })
            : t("Pedido el {fecha}", { fecha: fecha(req.requestedAt) })}
        </T>
      </View>
      {mine ? (
        <>
          <View style={{ marginTop: 16 }}>
            <ZoneWindow seed={f.cellId} point={point ? pointInCell(point.latE6, point.lonE6) : undefined} />
          </View>
          <View style={{ paddingHorizontal: 24 }}>
            <ZoneLegend withPoint={!!point} />
            <T style={{ marginTop: 16 }}>
              {!decided
                ? point
                  ? t("Zona {zona}. Si compartes, el punto se cifra en tu teléfono con la clave de esa cuenta: solo ella puede abrirlo. Micomar no lo ve.", { zona: zona(f.cellLatMin, f.cellLonMin) })
                  : t("El punto de este hallazgo no está en este dispositivo. Para compartirlo, abre Micomar en el teléfono donde lo registraste. Desde aquí solo puedes rechazar.")
                : req.status === "approved"
                  ? t("El punto viajó cifrado y solo esa cuenta puede abrirlo. Quedó anotado en el registro público que lo recibió; no puedes deshacerlo, y esa persona podría mostrárselo a otros.")
                  : t("No se compartió nada. La decisión quedó anotada en el registro público.")}
            </T>
            {!decided && point ? (
              <T v="bodyS" soft style={{ marginTop: 8 }}>
                {t("Compartir no se puede deshacer: quien recibe el punto lo conoce para siempre.")}
              </T>
            ) : null}
            {problem ? <Problem text={t(problem)} /> : null}
            <LinkText label={t("Ver el registro público de este hallazgo")} onPress={() => router.push(`/registro/${f.id}`)} style={{ marginTop: 8 }} />
          </View>
        </>
      ) : (
        <View style={{ paddingHorizontal: 24 }}>
          <Notice title={t("Esta solicitud es sobre un hallazgo de otra cuenta")} body={t("Solo quien encontró el hongo puede responderla.")} />
        </View>
      )}
    </Screen>
  );
}
