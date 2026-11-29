// D7 Insignia: detalle de una insignia ganada
import { router, useLocalSearchParams } from "expo-router";
import { Linking, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useAccount } from "@/lib/account";
import { getFindingAt, listBadges } from "@/lib/chain";
import { explorerAddress } from "@/lib/config";
import { speciesById } from "@/lib/species";
import { useLoad } from "@/lib/useLoad";
import { fecha, useT, zona } from "@/ui/i18n";
import { Capsule, Hongo, LinkText, Notice, Screen, Spinner, T, Tag, TopBar } from "@/ui/kit";
import { C } from "@/ui/theme";

const BLOB = "M48 6 C66 2 88 12 92 34 C97 56 90 82 66 90 C44 97 16 92 8 68 C1 46 10 18 30 9 C36 6 42 7 48 6 Z";

export default function Insignia() {
  const t = useT();
  const { species } = useLocalSearchParams<{ species: string }>();
  const { account } = useAccount();
  const sp = speciesById(Number(species));
  const { data, error, loading } = useLoad(async () => {
    if (!account) return null;
    const badge = (await listBadges(account.publicKey)).find((b) => b.speciesId === sp.id);
    if (!badge) return null;
    return { badge, finding: await getFindingAt(badge.finding) };
  }, [account?.publicKey.toBase58(), species]);

  if (loading && !data) return <Screen><TopBar back title={t("Insignia")} /><Spinner /></Screen>;
  if (error || !data) return <Screen><TopBar back title={t("Insignia")} /><Notice title={t("Aún no ganas la insignia de {especie}", { especie: t(sp.name).toLowerCase() })} body={error ? t(error) : t("Se gana cuando dos validadores confirman un hallazgo tuyo de esta especie.")} /></Screen>;

  const { badge, finding } = data;
  return (
    <Screen footer={finding ? <Capsule kind="outline" label={t("Ver el hallazgo que la ganó")} onPress={() => router.push(`/hallazgo/${finding.id}`)} /> : null}>
      <TopBar back title={t("Insignia")} />
      <View style={{ alignItems: "center", marginTop: 8 }}>
        <View style={{ width: 240, height: 240, alignItems: "center", justifyContent: "center" }}>
          <Svg width={240} height={240} viewBox="0 0 100 100" style={{ position: "absolute" }}>
            <Path d={BLOB} fill={C.land} stroke={C.ink} strokeWidth={1.2} />
          </Svg>
          <Hongo speciesId={sp.id} size={168} />
        </View>
      </View>
      <T v="hero" style={{ marginTop: 16 }}>
        {t(sp.name)}
      </T>
      <T v="latin" style={{ marginTop: 4 }}>
        {sp.latin}
      </T>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <Tag kind="ink" icon="check" label={t("Ganada el {fecha}", { fecha: fecha(badge.earnedAt) })} />
        {finding ? <Tag label={t("Hallazgo N.º {numero}", { numero: finding.id })} /> : null}
      </View>
      <T style={{ marginTop: 16 }}>
        {finding
          ? t("Dos validadores confirmaron tu hallazgo en la zona {zona}. La insignia está atada a tu cuenta: no se puede vender, regalar ni mover a otra.", { zona: zona(finding.cellLatMin, finding.cellLonMin) })
          : t("Dos validadores confirmaron tu hallazgo. La insignia está atada a tu cuenta: no se puede vender, regalar ni mover a otra.")}
      </T>
      <T v="bodyS" soft style={{ marginTop: 8 }}>
        {t("El dibujo es una ilustración de la especie, no tu foto.")}
      </T>
      <LinkText label={t("Ver la insignia en el explorador de Solana")} onPress={() => Linking.openURL(explorerAddress(badge.address.toBase58()))} />
    </Screen>
  );
}
