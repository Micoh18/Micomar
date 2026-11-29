// E1 Validar (un hallazgo por pantalla) · E2 Cola vacía · E3 No eres validador
import type { PublicKey } from "@solana/web3.js";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAccount } from "@/lib/account";
import { demoValidate, isActiveValidator, listFindings, listValidations, sendSponsored } from "@/lib/chain";
import { DEMO_VALIDATORS, SPONSOR } from "@/lib/config";
import { ixValidateFinding, type Finding, type Validation } from "@/lib/program";
import { speciesById } from "@/lib/species";
import { friendly, useLoad } from "@/lib/useLoad";
import { fecha, useT, zona } from "@/ui/i18n";
import { Capsule, Chip, FindingPhoto, Icon, IconButton, LinkText, Notice, Spinner, T, Tag, TopBar } from "@/ui/kit";
import { C, S } from "@/ui/theme";

type Data = { isValidator: boolean; pending: Finding[]; votes: Validation[] };

export default function Validar() {
  const t = useT();
  const { account } = useAccount();
  const [demo, setDemo] = useState<0 | 1 | 2>(0); // 0: mi cuenta; 1 o 2: validador de demostración
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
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
      setMessage({ ok: true, text: approve ? t("Confirmaste {especie} · N.º {id}", { especie: t(sp!.name).toLowerCase(), id: current.id }) : t("Rechazaste la especie · N.º {id}", { id: current.id }) });
      await reload();
    } catch (e) {
      setMessage({ ok: false, text: friendly(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.water }} edges={["top"]}>
      <View style={{ width: "100%", maxWidth: S.maxWidth, alignSelf: "center", flex: 1 }}>
        <TopBar large title={t("Validar")} right={<IconButton name="refresh" label={t("Actualizar")} onPress={reload} />} />

        <ScrollView contentContainerStyle={{ paddingHorizontal: S.margin, paddingBottom: 24 }}>
          {loading && !data ? <Spinner label={t("Leyendo la cola de revisión")} /> : null}
          {error ? <Notice title={t("No se pudo leer la cola")} body={t(error)} action={t("Volver a intentar")} onAction={reload} /> : null}

          {data && !data.isValidator ? (
            <View style={{ marginBottom: 8 }}>
              {demo === 0 ? (
                <>
                  <T v="display" style={{ marginTop: 16 }}>
                    {t("Tu cuenta no es validadora")}
                  </T>
                  <T style={{ marginTop: 12 }}>
                    {t("Confirmar la especie de un hallazgo lo hacen personas con experiencia en micología, en una lista cerrada que administra el equipo de Micomar. Así una insignia significa que dos de ellas vieron la foto.")}
                  </T>
                  <T v="title" style={{ marginTop: 32 }}>
                    {t("Modo demostración")}
                  </T>
                  <T style={{ marginTop: 4 }}>
                    {t("En esta versión de prueba puedes votar como uno de los dos validadores de demostración que opera el equipo, para recorrer el flujo completo. En una versión real esto no existe.")}
                  </T>
                </>
              ) : (
                <T v="bodyS" soft style={{ marginTop: 4 }}>
                  {t("Modo demostración: votas como un validador operado por el equipo.")}
                </T>
              )}
              <View style={{ flexDirection: "row", columnGap: 8, flexWrap: "wrap", marginTop: 8 }}>
                <Chip label={t("Validador de demostración 1")} selected={demo === 1} onPress={() => setDemo(demo === 1 ? 0 : 1)} />
                <Chip label={t("Validador de demostración 2")} selected={demo === 2} onPress={() => setDemo(demo === 2 ? 0 : 2)} />
              </View>
            </View>
          ) : null}

          {message ? (
            // Hecho: bloque de tinta con visto. Problema: contorno con aviso. La diferencia va en forma e icono.
            <View
              style={{ flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: message.ok ? C.ink : C.water, borderWidth: 2, borderColor: C.ink, borderRadius: 4, padding: 12, marginTop: 8 }}
              accessibilityLiveRegion="polite"
            >
              <Icon name={message.ok ? "check" : "error-outline"} size={20} color={message.ok ? C.water : C.ink} />
              <T v="bodyS" style={{ flex: 1, color: message.ok ? C.water : C.ink }}>
                {message.ok ? message.text : t(message.text)}
              </T>
            </View>
          ) : null}

          {acting && current && sp ? (
            <View style={{ marginTop: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Tag label={t("N.º {id}", { id: current.id })} />
                <T v="bodyS" soft>
                  {queue.length === 1 ? t("Último de la cola · {fecha}", { fecha: fecha(current.createdAt) }) : t("Quedan {n} · {fecha}", { n: queue.length, fecha: fecha(current.createdAt) })}
                </T>
              </View>
              <FindingPhoto photoUri={current.photoUri} speciesId={current.speciesId} height={280} />
              <T v="bodyS" soft style={{ marginTop: 12 }}>
                {t("Quien lo encontró propone")}
              </T>
              <T v="display" style={{ marginTop: 4 }}>
                {t(sp.name)}
              </T>
              <T v="latin">{sp.latin}</T>
              <T v="bodyS" soft style={{ marginTop: 8 }}>
                {t("Zona {zona} · {n} de 2 confirmaciones", { zona: zona(current.cellLatMin, current.cellLonMin), n: current.approvals })}
              </T>
              <View style={{ gap: 12, marginTop: 20 }}>
                <Capsule label={t("Sí, es {especie}", { especie: t(sp.name).toLowerCase() })} icon="check" onPress={() => vote(true)} busy={busy === "yes"} disabled={busy != null} />
                <Capsule kind="outline" label={t("No, es otra especie")} icon="close" onPress={() => vote(false)} busy={busy === "no"} disabled={busy != null} />
                <LinkText label={t("No estoy seguro, pasar al siguiente")} onPress={() => setSkipped([...skipped, current.address.toBase58()])} />
              </View>
            </View>
          ) : null}

          {acting && data && !current ? (
            <Notice
              title={t("No hay hallazgos por revisar")}
              body={skipped.length ? t("Dejaste algunos sin decidir.") : t("Cuando alguien registre un hongo, aparecerá aquí con su foto.")}
              action={skipped.length ? t("Volver a ver los que pasé") : undefined}
              onAction={() => setSkipped([])}
            />
          ) : null}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
