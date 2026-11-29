// E1 Validar (un hallazgo por pantalla) · E2 Cola vacía · E3 No eres validador
import type { PublicKey } from "@solana/web3.js";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAccount } from "@/lib/account";
import { demoValidate, isActiveValidator, listFindings, listValidations, sendSponsored } from "@/lib/chain";
import { DEMO_VALIDATORS, SPONSOR } from "@/lib/config";
import { cellLabel } from "@/lib/geo";
import { ixValidateFinding, type Finding, type Validation } from "@/lib/program";
import { speciesById } from "@/lib/species";
import { fecha, friendly, useLoad } from "@/lib/useLoad";
import { Capsule, Chip, FindingPhoto, IconButton, LinkText, Notice, Spinner, T, Tag } from "@/ui/kit";
import { C, S } from "@/ui/theme";

type Data = { isValidator: boolean; pending: Finding[]; votes: Validation[] };

export default function Validar() {
  const { account } = useAccount();
  const [demo, setDemo] = useState<0 | 1 | 2>(0); // 0: mi cuenta; 1 o 2: validador de demostración
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);

  const { data, error, loading, reload } = useLoad<Data | null>(async () => {
    if (!account) return null;
    const [isValidator, all, votes] = await Promise.all([isActiveValidator(account.publicKey), listFindings(), listValidations()]);
    return { isValidator, pending: all.filter((f) => f.status === "pending").reverse(), votes };
  }, [account?.publicKey.toBase58()]);

  const voter: PublicKey | null = !account ? null : demo ? DEMO_VALIDATORS[demo - 1] : account.publicKey;
  const acting = !!data && (data.isValidator || demo > 0);
  const queue =
    data && voter
      ? data.pending.filter(
          (f) => !f.finder.equals(voter) && !data.votes.some((v) => v.finding.equals(f.address) && v.validator.equals(voter)) && !skipped.includes(f.address.toBase58()),
        )
      : [];
  const current = queue[0];
  const sp = current ? speciesById(current.speciesId) : null;

  const vote = async (approve: boolean) => {
    if (!current || !account) return;
    setBusy(approve ? "yes" : "no");
    setMessage(null);
    try {
      if (demo) await demoValidate(current.address, demo, approve);
      else await sendSponsored([ixValidateFinding({ finding: current.address, authority: account.publicKey, payer: SPONSOR, approve })], account, 100_000);
      setMessage(approve ? `Confirmaste ${sp!.name.toLowerCase()} · N.º ${current.id}` : `Rechazaste la especie · N.º ${current.id}`);
      await reload();
    } catch (e) {
      setMessage(friendly(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.water }} edges={["top"]}>
      <View style={{ width: "100%", maxWidth: S.maxWidth, alignSelf: "center", flex: 1 }}>
        <View style={{ height: 64, flexDirection: "row", alignItems: "center", paddingLeft: S.margin, paddingRight: 12 }}>
          <T v="headline" style={{ flex: 1 }} accessibilityRole="header">
            Validar
          </T>
          <IconButton name="refresh" label="Actualizar" onPress={reload} />
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: S.margin, paddingBottom: 24 }}>
          {loading && !data ? <Spinner label="Leyendo la cola de revisión" /> : null}
          {error ? <Notice title="No se pudo leer la cola" body={error} action="Volver a intentar" onAction={reload} /> : null}

          {data && !data.isValidator ? (
            <View style={{ marginBottom: 8 }}>
              {demo === 0 ? (
                <>
                  <T v="display" style={{ marginTop: 16 }}>
                    Tu cuenta no es validadora
                  </T>
                  <T style={{ marginTop: 12 }}>
                    Confirmar la especie de un hallazgo lo hacen personas con experiencia en micología, en una lista cerrada que administra el equipo de Micomar. Así una insignia significa que dos de ellas vieron la foto.
                  </T>
                  <T v="title" style={{ marginTop: 32 }}>
                    Modo demostración
                  </T>
                  <T style={{ marginTop: 4 }}>
                    En esta versión de prueba puedes votar como uno de los dos validadores de demostración que opera el equipo, para recorrer el flujo completo. En una versión real esto no existe.
                  </T>
                </>
              ) : (
                <T v="bodyS" soft style={{ marginTop: 4 }}>
                  Modo demostración: votas como un validador operado por el equipo.
                </T>
              )}
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                <Chip label="Validador de demostración 1" selected={demo === 1} onPress={() => setDemo(demo === 1 ? 0 : 1)} />
                <Chip label="Validador de demostración 2" selected={demo === 2} onPress={() => setDemo(demo === 2 ? 0 : 2)} />
              </View>
            </View>
          ) : null}

          {message ? (
            <View style={{ backgroundColor: C.ink, borderRadius: 4, padding: 12, marginTop: 8 }} accessibilityLiveRegion="polite">
              <T v="bodyS" style={{ color: C.water }}>
                {message}
              </T>
            </View>
          ) : null}

          {acting && current && sp ? (
            <View style={{ marginTop: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Tag label={`N.º ${current.id}`} />
                <T v="bodyS" soft>
                  {queue.length === 1 ? "Último de la cola" : `Quedan ${queue.length}`} · {fecha(current.createdAt)}
                </T>
              </View>
              <FindingPhoto photoUri={current.photoUri} speciesId={current.speciesId} height={280} />
              <T v="bodyS" soft style={{ marginTop: 12 }}>
                Quien lo encontró propone
              </T>
              <T v="display" style={{ marginTop: 4 }}>
                {sp.name}
              </T>
              <T v="latin">{sp.latin}</T>
              <T v="bodyS" soft style={{ marginTop: 8 }}>
                Zona {cellLabel(current.cellLatMin, current.cellLonMin)} · {current.approvals} de 2 confirmaciones
              </T>
              <View style={{ gap: 12, marginTop: 20 }}>
                <Capsule label={`Sí, es ${sp.name.toLowerCase()}`} icon="check" onPress={() => vote(true)} busy={busy === "yes"} disabled={busy != null} />
                <Capsule kind="outline" label="No, es otra especie" icon="close" onPress={() => vote(false)} busy={busy === "no"} disabled={busy != null} />
                <LinkText label="No estoy seguro, pasar al siguiente" onPress={() => setSkipped([...skipped, current.address.toBase58()])} />
              </View>
            </View>
          ) : null}

          {acting && data && !current ? (
            <Notice
              title="No hay hallazgos por revisar"
              body={skipped.length ? "Dejaste algunos sin decidir." : "Cuando alguien registre un hongo, aparecerá aquí con su foto."}
              action={skipped.length ? "Volver a ver los que pasé" : undefined}
              onAction={() => setSkipped([])}
            />
          ) : null}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
