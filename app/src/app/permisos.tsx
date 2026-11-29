// A2 Permisos: explica cámara y ubicación antes del diálogo del sistema
import { useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Capsule, Icon, LinkText, Screen, T, type IconName } from "@/ui/kit";

const Item = ({ icon, title, body }: { icon: IconName; title: string; body: string }) => (
  <View style={{ flexDirection: "row", gap: 16, marginTop: 24 }}>
    <Icon name={icon} size={28} />
    <View style={{ flex: 1 }}>
      <T v="title">{title}</T>
      <T style={{ marginTop: 4 }}>{body}</T>
    </View>
  </View>
);

export default function Permisos() {
  const [, requestCamera] = useCameraPermissions();
  const [busy, setBusy] = useState(false);

  const allow = async () => {
    setBusy(true);
    try {
      await Location.requestForegroundPermissionsAsync();
      await requestCamera();
    } catch {
      // Si el sistema no muestra el diálogo, se vuelve a pedir al registrar.
    } finally {
      setBusy(false);
      router.replace("/mapa");
    }
  };

  return (
    <Screen
      footer={
        <>
          <Capsule label="Continuar" onPress={allow} busy={busy} />
          <LinkText label="Ahora no" onPress={() => router.replace("/mapa")} />
        </>
      }
    >
      <View style={{ height: 32 }} />
      <T v="display">Dos permisos, para registrar</T>
      <Item icon="photo-camera" title="Cámara" body="Para fotografiar el hongo. La app quita de la foto los datos de ubicación antes de publicarla." />
      <Item
        icon="my-location"
        title="Ubicación precisa"
        body="Para calcular en qué zona estás. El punto exacto se usa dentro del teléfono para generar la prueba y no se envía a ningún servidor."
      />
      <T v="bodyS" soft style={{ marginTop: 24 }}>
        Puedes mirar el mapa sin dar ningún permiso. Se piden solo para registrar un hallazgo.
      </T>
    </Screen>
  );
}
