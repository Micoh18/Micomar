// C2 Especie: aviso del fondo, foto ya sin EXIF y especie propuesta
import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { useAccount } from "@/lib/account";
import { draft } from "@/lib/draft";
import { cellOf, encodeLatLon } from "@/lib/geo";
import { savePoint, upsertMine } from "@/lib/mine";
import { dataUri, preparePhoto, type PreparedPhoto } from "@/lib/photos";
import { SPECIES } from "@/lib/species";
import { friendly } from "@/lib/useLoad";
import { commitmentOf, newSalt, toBe32, toHex } from "@/lib/zk";
import { useT, zona } from "@/ui/i18n";
import { Capsule, Hongo, Icon, Problem, Rule, Screen, Spinner, T, TopBar } from "@/ui/kit";
import { C } from "@/ui/theme";

export default function Especie() {
  const t = useT();
  const { account } = useAccount();
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speciesId, setSpeciesId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!draft.photoUri) return;
    preparePhoto(draft.photoUri)
      .then(setPhoto)
      .catch((e) => setError(friendly(e)));
  }, []);

  if (!draft.photoUri || !draft.coords || !account) return <Redirect href="/registrar" />;
  const { latE6, lonE6 } = encodeLatLon(draft.coords.lat, draft.coords.lon);
  const cell = cellOf(latE6, lonE6);

  const save = async () => {
    if (!photo || speciesId == null) return;
    setBusy(true);
    try {
      const salt = newSalt();
      const commitment = toHex(toBe32(commitmentOf(latE6, lonE6, salt)));
      await savePoint(commitment, { latE6, lonE6, salt });
      await upsertMine(account.publicKey, {
        commitment,
        speciesId,
        cellLatMin: cell.cellLatMin,
        cellLonMin: cell.cellLonMin,
        createdAt: Date.now(),
        state: "queued",
        photo: photo.base64,
        photoHash: photo.hashHex,
      });
      router.replace(`/registrar/publicar?c=${commitment}`);
    } catch (e) {
      setError(friendly(e));
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Capsule label={speciesId == null ? t("Elige la especie") : t("Registrar en la zona")} onPress={save} disabled={speciesId == null || !photo} busy={busy} />}>
      <TopBar back title={t("¿Qué hongo es?")} />
      {photo ? (
        <Image source={{ uri: dataUri(photo.base64) }} style={{ width: "100%", height: 220, borderWidth: 2, borderColor: C.ink, backgroundColor: C.ink }} resizeMode="contain" accessibilityLabel={t("Tu foto del hallazgo")} />
      ) : !error ? (
        <Spinner label={t("Quitando los datos de ubicación de la foto")} />
      ) : null}
      {/* También cuando ya hay foto: si falla el guardado, el motivo tiene que verse. */}
      {error ? <Problem text={t(error)} style={photo ? undefined : { marginTop: 8 }} /> : null}
      <View style={{ flexDirection: "row", gap: 12, marginTop: 16 }}>
        <Icon name="visibility" />
        <View style={{ flex: 1 }}>
          <T v="label">{t("Mira el fondo de la foto")}</T>
          <T v="bodyS" soft>
            {t("La app ya quitó de la foto los datos de ubicación. Lo que no puede quitar es lo que se ve: un cerro, un letrero o un sendero reconocible pueden delatar el lugar.")}
          </T>
        </View>
      </View>
      <T v="bodyS" soft style={{ marginTop: 12 }}>
        {t("Se publicará en la zona {zona}.", { zona: zona(cell.cellLatMin, cell.cellLonMin) })}
      </T>

      <T v="title" style={{ marginTop: 24 }}>
        {t("Tu propuesta de especie")}
      </T>
      <View style={{ marginTop: 4 }} accessibilityRole="radiogroup" accessibilityLabel={t("Tu propuesta de especie")}>
        {SPECIES.map((s, i) => {
          const on = speciesId === s.id;
          return (
            <View key={s.id}>
              {i > 0 ? <Rule /> : null}
              <Pressable
                onPress={() => setSpeciesId(s.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                android_ripple={{ color: "rgba(44,46,42,0.14)" }}
                style={({ pressed }) => ({ minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}
              >
                <Hongo speciesId={s.id} size={48} />
                <View style={{ flex: 1 }}>
                  <T v="label">{t(s.name)}</T>
                  <T v="latin">{s.latin}</T>
                </View>
                <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.ink, alignItems: "center", justifyContent: "center" }}>
                  {on ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.ink }} /> : null}
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>
      <T v="bodyS" soft style={{ marginTop: 16 }}>
        {t("Es tu propuesta: dos validadores revisan la foto y confirman o corrigen la especie.")}
      </T>
    </Screen>
  );
}
