// F1 Cuenta y ajustes
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, Platform, Pressable, View } from "react-native";
import { useAccount } from "@/lib/account";
import { PROGRAM_ID, explorerAddress } from "@/lib/config";
import { Capsule, Icon, Row, Rule, Screen, T, TopBar } from "@/ui/kit";
import { C } from "@/ui/theme";

export default function Cuenta() {
  const { account, forget } = useAccount();
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  if (!account) return null;
  const address = account.publicKey.toBase58();
  const device = Platform.OS === "web" ? "navegador" : "teléfono";
  const chevron = <Icon name="chevron-right" />;

  return (
    <Screen>
      <TopBar back title="Cuenta y ajustes" />
      <T v="title" style={{ marginTop: 8 }}>
        Tu cuenta
      </T>
      <T v="bodyS" soft style={{ marginTop: 4 }}>
        {account.kind === "local" ? `Creada en este ${device}. Es pública: con ella se firman tus hallazgos.` : "Conectada desde tu wallet. Es pública: con ella se firman tus hallazgos."}
      </T>
      <T v="data" selectable style={{ marginTop: 12 }}>
        {address}
      </T>
      <Pressable
        onPress={async () => {
          await Clipboard.setStringAsync(address);
          setCopied(true);
        }}
        accessibilityRole="button"
        style={{ minHeight: 48, justifyContent: "center", alignSelf: "flex-start" }}
      >
        <T v="label" style={{ textDecorationLine: "underline" }}>
          {copied ? "Dirección copiada" : "Copiar la dirección"}
        </T>
      </Pressable>

      <View style={{ marginTop: 16 }}>
        <Rule />
        {account.kind === "local" ? (
          <>
            <Row title="Clave de respaldo" subtitle="La única forma de recuperar tu cuenta" right={chevron} onPress={() => router.push("/respaldo")} />
            <Rule />
          </>
        ) : null}
        <Row title="Qué protege Micomar y qué no" subtitle="Garantías y límites, sin letra chica" right={chevron} onPress={() => router.push("/garantias")} />
        <Rule />
        <Row title="Ver tu cuenta en el explorador" subtitle="Todo lo que firmaste es público" right={<Icon name="open-in-new" />} onPress={() => Linking.openURL(explorerAddress(address))} />
        <Rule />
        <Row title="Programa de Micomar" subtitle="Red de pruebas de Solana (devnet)" right={<Icon name="open-in-new" />} onPress={() => Linking.openURL(explorerAddress(PROGRAM_ID.toBase58()))} />
        <Rule />
      </View>

      <T v="title" style={{ marginTop: 32 }}>
        Borrar los datos de este {device}
      </T>
      <T v="bodyS" soft style={{ marginTop: 4 }}>
        Borra la cuenta, la cola y los puntos exactos guardados aquí. Lo publicado sigue en el registro, pero los puntos no se pueden recuperar: nadie más los tiene.
      </T>
      {confirming ? (
        <View style={{ gap: 12, marginTop: 16 }}>
          <T v="label">¿Borrar todo? Sin tu clave de respaldo pierdes también la cuenta.</T>
          <Pressable
            onPress={async () => {
              await forget();
              router.replace("/bienvenida");
            }}
            accessibilityRole="button"
            style={{ height: 56, borderRadius: 28, borderWidth: 2, borderColor: C.danger, alignItems: "center", justifyContent: "center" }}
          >
            <T v="label" style={{ color: C.danger }}>
              Sí, borrar los datos
            </T>
          </Pressable>
          <Capsule kind="outline" label="No, conservarlos" icon="close" onPress={() => setConfirming(false)} />
        </View>
      ) : (
        <Pressable onPress={() => setConfirming(true)} accessibilityRole="button" style={{ minHeight: 48, justifyContent: "center", alignSelf: "flex-start" }}>
          <T v="label" style={{ color: C.danger, textDecorationLine: "underline" }}>
            Borrar datos
          </T>
        </Pressable>
      )}
    </Screen>
  );
}
