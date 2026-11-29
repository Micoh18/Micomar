// A1 Bienvenida
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useAccount } from "@/lib/account";
import { friendly } from "@/lib/useLoad";
import { useT } from "@/ui/i18n";
import { Capsule, Field, LangPicker, LinkText, Problem, Screen, T } from "@/ui/kit";
import { ZoneLegend, ZoneWindow } from "@/ui/ZoneWindow";

export default function Bienvenida() {
  const t = useT();
  const { createLocal, importLocal, connect, walletAvailable } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [secret, setSecret] = useState("");

  const run = (fn: () => Promise<void>, next: "/permisos" | "/respaldo") => async () => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      router.replace(next);
    } catch (e) {
      setError(friendly(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      pad={false}
      footer={
        restoring ? (
          <>
            <Capsule label={t("Recuperar mi cuenta")} onPress={run(() => importLocal(secret), "/permisos")} busy={busy} disabled={!secret.trim()} />
            <LinkText label={t("Volver")} onPress={() => setRestoring(false)} />
          </>
        ) : (
          <>
            <Capsule label={t("Empezar")} onPress={run(createLocal, "/respaldo")} busy={busy} />
            {walletAvailable ? <Capsule kind="outline" label={t("Ya tengo una wallet")} onPress={run(connect, "/permisos")} disabled={busy} /> : null}
            <LinkText label={t("Tengo una clave de respaldo")} onPress={() => setRestoring(true)} />
          </>
        )
      }
    >
      <View style={{ paddingHorizontal: 24, paddingTop: 32 }}>
        <T v="headline">Micomar</T>
        {/* El idioma se elige antes que nada: es lo primero del flujo de creación de cuenta. */}
        <LangPicker style={{ marginTop: 8 }} />
        <T v="hero" style={{ marginTop: 16 }}>
          {t("Registra el hongo. El lugar se queda contigo.")}
        </T>
      </View>
      <View style={{ marginTop: 24 }}>
        <ZoneWindow seed={7} height={232} square={136} />
      </View>
      <View style={{ paddingHorizontal: 24 }}>
        <ZoneLegend />
        <T style={{ marginTop: 16 }}>
          {t("Se publica solo una zona de unos 11 km y una prueba de que tu hallazgo está dentro. El punto exacto no sale de tu teléfono.")}
        </T>
        {restoring ? (
          <Field label={t("Clave de respaldo")} value={secret} onChangeText={setSecret} multiline mono helper={t("La que guardaste al crear tu cuenta.")} />
        ) : null}
        {error ? <Problem text={t(error)} /> : null}
      </View>
    </Screen>
  );
}
