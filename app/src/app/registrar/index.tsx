// C1 Cámara: foto con la precisión del GPS a la vista
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Linking, Platform, View } from "react-native";
import { draft, resetDraft } from "@/lib/draft";
import { useT } from "@/ui/i18n";
import { Capsule, LinkText, Screen, T, Tag, TopBar } from "@/ui/kit";
import { C } from "@/ui/theme";

type Gps = { state: "buscando" } | { state: "ok"; lat: number; lon: number; accuracy: number | null } | { state: "denegado" } | { state: "error" };

export default function Camara() {
  const t = useT();
  const cam = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [gps, setGps] = useState<Gps>({ state: "buscando" });
  const [busy, setBusy] = useState(false);
  const [camReady, setCamReady] = useState(false);

  const locate = useCallback(async () => {
    setGps({ state: "buscando" });
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return setGps({ state: "denegado" });
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      setGps({ state: "ok", lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy });
    } catch {
      setGps({ state: "error" });
    }
  }, []);

  useEffect(() => {
    resetDraft();
    locate();
    if (permission && !permission.granted && permission.canAskAgain) requestPermission();
  }, [locate, permission?.granted]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = (photoUri: string) => {
    if (gps.state !== "ok") return;
    draft.photoUri = photoUri;
    draft.coords = { lat: gps.lat, lon: gps.lon, accuracy: gps.accuracy };
    router.push("/registrar/especie");
  };

  const shoot = async () => {
    setBusy(true);
    try {
      const pic = await cam.current?.takePictureAsync({ quality: 0.8, exif: false });
      if (pic?.uri) next(pic.uri);
    } finally {
      setBusy(false);
    }
  };

  const pick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, exif: false });
    if (!res.canceled && res.assets[0]) next(res.assets[0].uri);
  };

  const located = gps.state === "ok";
  const gpsLabel =
    gps.state === "ok"
      ? gps.accuracy != null
        ? t("Ubicación lista · precisión ±{metros} m", { metros: Math.round(gps.accuracy) })
        : t("Ubicación lista")
      : gps.state === "buscando"
        ? t("Buscando tu ubicación…")
        : gps.state === "denegado"
          ? t("Sin permiso de ubicación")
          : t("No se pudo obtener la ubicación");

  return (
    <Screen
      scroll={false}
      pad={false}
      footer={
        <>
          {permission?.granted ? <Capsule label={t("Tomar la foto")} icon="photo-camera" onPress={shoot} busy={busy} disabled={!located || !camReady} /> : null}
          <Capsule kind={permission?.granted ? "outline" : "action"} label={t("Elegir una foto guardada")} icon="photo-library" onPress={pick} disabled={!located} />
        </>
      }
    >
      <TopBar close title={t("Registrar hallazgo")} />
      <View style={{ flex: 1, borderTopWidth: 2, borderBottomWidth: 2, borderColor: C.ink, backgroundColor: C.ink }}>
        {permission?.granted ? (
          <CameraView ref={cam} style={{ flex: 1 }} facing="back" onCameraReady={() => setCamReady(true)} />
        ) : (
          <View style={{ flex: 1, backgroundColor: C.water, padding: 24, justifyContent: "center" }}>
            <T v="title">{t("La cámara no está disponible")}</T>
            <T soft style={{ marginTop: 8 }}>
              {permission && !permission.canAskAgain
                ? t("El permiso de cámara está denegado. Puedes activarlo en los ajustes o elegir una foto que ya tengas.")
                : t("Puedes dar el permiso de cámara o elegir una foto que ya tengas.")}
            </T>
            {permission?.canAskAgain ? <LinkText label={t("Dar permiso de cámara")} onPress={requestPermission} /> : Platform.OS !== "web" ? <LinkText label={t("Abrir ajustes")} onPress={() => Linking.openSettings()} /> : null}
          </View>
        )}
        <View style={{ position: "absolute", top: 12, left: 12 }}>
          <Tag kind={located ? "ink" : "sun"} icon={located ? "my-location" : "location-searching"} label={gpsLabel} />
        </View>
      </View>
      <View style={{ paddingHorizontal: 24, paddingTop: 12 }}>
        {gps.state === "denegado" || gps.state === "error" ? (
          <>
            <T v="bodyS">
              {gps.state === "denegado"
                ? t("Sin ubicación no se puede calcular la zona ni generar la prueba. Activa el permiso de ubicación precisa para registrar.")
                : t("Sin ubicación no se puede calcular la zona ni generar la prueba. Sal a cielo abierto y vuelve a intentar.")}
            </T>
            <LinkText label={t("Volver a buscar la ubicación")} onPress={locate} />
          </>
        ) : (
          <T v="bodyS" soft>
            {t("Encuadra solo el hongo. Tu ubicación se usa dentro del teléfono para calcular la zona; no se envía.")}
          </T>
        )}
      </View>
    </Screen>
  );
}
