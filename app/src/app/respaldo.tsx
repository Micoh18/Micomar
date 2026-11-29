// A3 Cuenta creada · respaldo (solo cuenta creada en el teléfono)
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { useAccount } from "@/lib/account";
import { Capsule, LinkText, Screen, T, TopBar } from "@/ui/kit";
import { C } from "@/ui/theme";

export default function Respaldo() {
  const { account, backupKey } = useAccount();
  const [key, setKey] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const fromSettings = router.canGoBack();

  useEffect(() => {
    backupKey().then(setKey);
  }, [backupKey]);

  const next = () => (fromSettings ? router.back() : router.replace("/permisos"));

  return (
    <Screen
      footer={
        <>
          <Capsule label={fromSettings ? "Listo" : "Ya la guardé, continuar"} onPress={next} />
          {!fromSettings ? <LinkText label="Guardarla después" onPress={next} /> : null}
        </>
      }
    >
      {fromSettings ? <TopBar back title="Clave de respaldo" /> : <View style={{ height: 32 }} />}
      <T v="display">Guarda tu clave de respaldo</T>
      <T style={{ marginTop: 16 }}>
        Tu cuenta vive en este {Platform.OS === "web" ? "navegador" : "teléfono"}. Si lo pierdes o borras los datos, esta clave es la única forma de recuperar tus
        hallazgos e insignias. Micomar no la tiene y no puede recuperarla por ti.
      </T>
      <View style={{ marginTop: 24, borderWidth: 2, borderColor: C.ink, borderRadius: 4, padding: 16, minHeight: 112, justifyContent: "center" }}>
        {shown && key ? (
          <T v="data" selectable>
            {key}
          </T>
        ) : (
          <T v="bodyS" soft>
            Oculta. Mírala cuando nadie más vea la pantalla.
          </T>
        )}
      </View>
      <View style={{ flexDirection: "row", gap: 24 }}>
        <LinkText label={shown ? "Ocultar" : "Mostrar la clave"} onPress={() => setShown(!shown)} />
        <LinkText
          label={copied ? "Copiada" : "Copiar"}
          onPress={async () => {
            if (!key) return;
            await Clipboard.setStringAsync(key);
            setCopied(true);
          }}
        />
      </View>
      <T v="bodyS" soft style={{ marginTop: 8 }}>
        Cuenta: {account?.publicKey.toBase58()}
      </T>
      <T v="bodyS" soft style={{ marginTop: 16 }}>
        La clave recupera tu cuenta, no los puntos exactos: esos existen solo en este dispositivo.
      </T>
    </Screen>
  );
}
