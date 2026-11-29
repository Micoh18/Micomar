// B4 Pedir acceso: motivo + institución; la clave para recibir el punto nace en este teléfono
import { Buffer } from "buffer";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useAccount } from "@/lib/account";
import { getAccessAt, getFinding, sendSponsored } from "@/lib/chain";
import { SPONSOR } from "@/lib/config";
import { saveEncKey } from "@/lib/mine";
import { MAX_URI_LEN, accessPda, ixRequestAccess } from "@/lib/program";
import { newEncKeypair } from "@/lib/sealed";
import { speciesById } from "@/lib/species";
import { friendly, useLoad } from "@/lib/useLoad";
import { useT, zona } from "@/ui/i18n";
import { Capsule, Field, Notice, Problem, Screen, Spinner, T, TopBar } from "@/ui/kit";

export default function Pedir() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { account } = useAccount();
  const { data: f, loading, error } = useLoad(() => getFinding(BigInt(id)), [id]);
  const [who, setWho] = useState("");
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const reason = [who.trim(), why.trim()].filter(Boolean).join(": ");
  const left = MAX_URI_LEN - Buffer.byteLength(reason, "utf8");

  const send = async () => {
    if (!f || !account) return;
    setBusy(true);
    setProblem(null);
    try {
      const enc = newEncKeypair();
      const address = accessPda(f.address, account.publicKey);
      // Una solicitud por cuenta y hallazgo: si ya existe, no se pisa su clave.
      if (await getAccessAt(address)) return router.replace(`/punto/${address.toBase58()}`);
      // Se guarda antes de enviar: sin esta clave el punto no se podría abrir.
      await saveEncKey(address.toBase58(), enc.secretKey);
      await sendSponsored([ixRequestAccess({ finding: f.address, researcher: account.publicKey, payer: SPONSOR, encPubkey: enc.publicKey, reason })], account, 100_000);
      router.replace(`/punto/${address.toBase58()}?enviada=1`);
    } catch (e) {
      setProblem(friendly(e));
      setBusy(false);
    }
  };

  if (loading && !f) return <Screen><TopBar back title={t("Pedir el punto exacto")} /><Spinner /></Screen>;
  if (error || !f) return <Screen><TopBar back title={t("Pedir el punto exacto")} /><Notice title={t("No se pudo leer el hallazgo")} body={error ? t(error) : undefined} /></Screen>;
  const sp = speciesById(f.speciesId);

  return (
    <Screen footer={<Capsule label={t("Enviar la solicitud")} onPress={send} busy={busy} disabled={!why.trim() || left < 0} />}>
      <TopBar back title={t("Pedir el punto exacto")} />
      <T v="display">
        {t("{especie} · N.º {id}", { especie: t(sp.name), id: f.id.toString() })}
      </T>
      <T soft style={{ marginTop: 8 }}>
        {t("Zona {zona}. Quien lo encontró lee tu motivo y decide. Si acepta, el punto llega cifrado solo para este dispositivo.", { zona: zona(f.cellLatMin, f.cellLonMin) })}
      </T>
      <Field label={t("Institución o proyecto (opcional)")} value={who} onChangeText={setWho} maxLength={40} />
      <Field
        label={t("Para qué necesitas el punto")}
        value={why}
        onChangeText={setWhy}
        multiline
        helper={
          left >= 0
            ? t("Quedan {n} caracteres. Sé concreto: es lo que verá quien decide.", { n: left })
            : t("Sobran {n} caracteres. El motivo se guarda en el registro público y tiene un largo máximo.", { n: -left })
        }
      />
      <T v="bodyS" soft style={{ marginTop: 16 }}>
        {t("Tu solicitud, el motivo y la respuesta quedan en el registro público del hallazgo, con tu cuenta. No se pueden borrar.")}
      </T>
      {problem ? <Problem text={t(problem)} /> : null}
    </Screen>
  );
}
