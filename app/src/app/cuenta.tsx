// F1 Cuenta y ajustes
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, Platform, Pressable, View } from "react-native";
import { useAccount } from "@/lib/account";
import { PROGRAM_ID, explorerAddress } from "@/lib/config";
import { useT } from "@/ui/i18n";
import { Capsule, Icon, LangPicker, LinkText, Row, Rule, Screen, T, TopBar } from "@/ui/kit";
import { C } from "@/ui/theme";

export default function Cuenta() {
  const t = useT();
  const { account, forget } = useAccount();
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  if (!account) return null;
  const address = account.publicKey.toBase58();
  const web = Platform.OS === "web";
  const chevron = <Icon name="chevron-right" />;

  return (
    <Screen>
      <TopBar back title={t("Cuenta y ajustes")} />
      <T v="title" style={{ marginTop: 8 }}>
        {t("Tu cuenta")}
      </T>
      <T v="bodyS" soft style={{ marginTop: 4 }}>
        {account.kind === "local"
          ? web
            ? t("Creada en este navegador. Es pública: con ella se firman tus hallazgos.")
            : t("Creada en este teléfono. Es pública: con ella se firman tus hallazgos.")
          : t("Conectada desde tu wallet. Es pública: con ella se firman tus hallazgos.")}
      </T>
      <T v="data" selectable style={{ marginTop: 12 }}>
        {address}
      </T>
      <LinkText
        label={copied ? t("Dirección copiada") : t("Copiar la dirección")}
        onPress={async () => {
          await Clipboard.setStringAsync(address);
          setCopied(true);
        }}
      />

      <View style={{ marginTop: 16 }}>
        <Rule />
        {account.kind === "local" ? (
          <>
            <Row title={t("Clave de respaldo")} subtitle={t("La única forma de recuperar tu cuenta")} right={chevron} onPress={() => router.push("/respaldo")} />
            <Rule />
          </>
        ) : null}
        <Row title={t("Qué protege Micomar y qué no")} subtitle={t("Garantías y límites, sin letra chica")} right={chevron} onPress={() => router.push("/garantias")} />
        <Rule />
        <Row title={t("Ver tu cuenta en el explorador")} subtitle={t("Todo lo que firmaste es público")} right={<Icon name="open-in-new" />} onPress={() => Linking.openURL(explorerAddress(address))} />
        <Rule />
        <Row title={t("Programa de Micomar")} subtitle={t("Red de pruebas de Solana (devnet)")} right={<Icon name="open-in-new" />} onPress={() => Linking.openURL(explorerAddress(PROGRAM_ID.toBase58()))} />
        <Rule />
      </View>

      <T v="title" style={{ marginTop: 32 }}>
        {t("Idioma")}
      </T>
      <LangPicker style={{ marginTop: 4 }} />

      <T v="title" style={{ marginTop: 40 }}>
        {web ? t("Borrar los datos de este navegador") : t("Borrar los datos de este teléfono")}
      </T>
      <T v="bodyS" soft style={{ marginTop: 4 }}>
        {t("Borra la cuenta, la cola y los puntos exactos guardados aquí. Lo publicado sigue en el registro, pero los puntos no se pueden recuperar: nadie más los tiene.")}
      </T>
      {confirming ? (
        <View style={{ gap: 12, marginTop: 16 }}>
          <T v="label">{t("¿Borrar todo? Sin tu clave de respaldo pierdes también la cuenta.")}</T>
          <Pressable
            onPress={async () => {
              await forget();
              router.replace("/bienvenida");
            }}
            accessibilityRole="button"
            style={({ pressed }) => ({ minHeight: 56, borderRadius: 28, borderWidth: 2, borderColor: C.danger, paddingHorizontal: 24, paddingVertical: 8, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}
          >
            <T v="label" style={{ color: C.danger }}>
              {t("Sí, borrar los datos")}
            </T>
          </Pressable>
          <Capsule kind="outline" label={t("No, conservarlos")} icon="close" onPress={() => setConfirming(false)} />
        </View>
      ) : (
        <Pressable onPress={() => setConfirming(true)} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 48, justifyContent: "center", alignSelf: "flex-start", opacity: pressed ? 0.6 : 1 })}>
          <T v="label" style={{ color: C.danger, textDecorationLine: "underline" }}>
            {t("Borrar datos")}
          </T>
        </Pressable>
      )}
    </Screen>
  );
}
