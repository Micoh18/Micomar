// D4 Tu hallazgo · solicitud (decidir) · D5 Punto compartido
import { PublicKey } from "@solana/web3.js";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { shortKey, useAccount } from "@/lib/account";
import { getAccessAt, getFindingAt, sendSponsored } from "@/lib/chain";
import { cellLabel, pointInCell } from "@/lib/geo";
import { loadPoint } from "@/lib/mine";
import { ixResolveAccess, type AccessRequest, type Finding } from "@/lib/program";
import { sealPoint, type Point } from "@/lib/sealed";
import { speciesById } from "@/lib/species";
import { fecha, friendly, useLoad } from "@/lib/useLoad";
import { toHex } from "@/lib/zk";
import { Capsule, LinkText, Notice, Screen, Spinner, T, Tag, TopBar } from "@/ui/kit";
import { ZoneLegend, ZoneWindow } from "@/ui/ZoneWindow";

type Data = { req: AccessRequest; finding: Finding; point: Point | null };

export default function Solicitud() {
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

  if (loading && !data) return <Screen><TopBar back title="Solicitud" /><Spinner /></Screen>;
  if (error || !data) return <Screen><TopBar back title="Solicitud" /><Notice title="No se pudo leer la solicitud" body={error ?? undefined} action="Volver a intentar" onAction={reload} /></Screen>;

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
        if (!point) throw new Error("El punto de este hallazgo no está en este dispositivo, así que desde aquí no se puede compartir.");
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
            <Capsule kind="private" label="Compartir solo con esta cuenta" icon="lock-open" onPress={() => decide(true)} busy={busy === "yes"} disabled={busy != null || !point} />
            <Capsule kind="outline" label="Rechazar" icon="close" onPress={() => decide(false)} busy={busy === "no"} disabled={busy != null} />
          </>
        ) : (
          <Capsule kind="outline" label="Volver a mis hallazgos" onPress={() => router.replace("/hallazgos")} />
        )
      }
    >
      <TopBar back title={`${sp.name} · N.º ${f.id}`} />
      <View style={{ paddingHorizontal: 24 }}>
        <T v="display">{!decided ? "Piden el punto exacto" : req.status === "approved" ? "Punto compartido" : "Solicitud rechazada"}</T>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <Tag kind={!decided ? "sun" : req.status === "approved" ? "ink" : "outline"} label={!decided ? "Por decidir" : req.status === "approved" ? "Compartido" : "Rechazada"} />
          <Tag label={`Cuenta ${shortKey(req.researcher)}`} />
        </View>
        <T v="title" style={{ marginTop: 20 }}>
          Motivo
        </T>
        <T style={{ marginTop: 4 }}>{req.reason}</T>
        <T v="bodyS" soft style={{ marginTop: 4 }}>
          Pedido el {fecha(req.requestedAt)}
          {decided ? ` · respondido el ${fecha(req.resolvedAt)}` : ""}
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
                  ? `Zona ${cellLabel(f.cellLatMin, f.cellLonMin)}. Si compartes, el punto se cifra en tu teléfono con la clave de esa cuenta: solo ella puede abrirlo. Micomar no lo ve.`
                  : "El punto de este hallazgo no está en este dispositivo. Para compartirlo, abre Micomar en el teléfono donde lo registraste. Desde aquí solo puedes rechazar."
                : req.status === "approved"
                  ? "El punto viajó cifrado y solo esa cuenta puede abrirlo. Quedó anotado en el registro público que lo recibió; no puedes deshacerlo, y esa persona podría mostrárselo a otros."
                  : "No se compartió nada. La decisión quedó anotada en el registro público."}
            </T>
            {!decided && point ? (
              <T v="bodyS" soft style={{ marginTop: 8 }}>
                Compartir no se puede deshacer: quien recibe el punto lo conoce para siempre.
              </T>
            ) : null}
            {problem ? (
              <T v="bodyS" style={{ marginTop: 12 }} accessibilityLiveRegion="polite">
                {problem}
              </T>
            ) : null}
            <LinkText label="Ver el registro público de este hallazgo" onPress={() => router.push(`/registro/${f.id}`)} />
          </View>
        </>
      ) : (
        <View style={{ paddingHorizontal: 24 }}>
          <Notice title="Esta solicitud es sobre un hallazgo de otra cuenta" body="Solo quien encontró el hongo puede responderla." />
        </View>
      )}
    </Screen>
  );
}
