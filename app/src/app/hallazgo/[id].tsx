// B3 Hallazgo público · y la vista del propio hallazgo (con el punto, solo en este teléfono)
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { shortKey, useAccount } from "@/lib/account";
import { getFinding, listAccessForFinding } from "@/lib/chain";
import { pointInCell } from "@/lib/geo";
import { loadPoint } from "@/lib/mine";
import type { AccessRequest, Finding } from "@/lib/program";
import type { Point } from "@/lib/sealed";
import { speciesById } from "@/lib/species";
import { useLoad } from "@/lib/useLoad";
import { toHex } from "@/lib/zk";
import { fecha, useT, zona } from "@/ui/i18n";
import { Capsule, FindingPhoto, LinkText, Notice, Row, Rule, Screen, Spinner, T, Tag, TopBar } from "@/ui/kit";
import { StatusTag } from "@/ui/status";
import { ZoneLegend, ZoneWindow } from "@/ui/ZoneWindow";

type Data = { finding: Finding; access: AccessRequest[]; point: Point | null };

export default function Hallazgo() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { account } = useAccount();
  const { data, error, loading, reload } = useLoad<Data | null>(async () => {
    const finding = await getFinding(BigInt(id));
    if (!finding) return null;
    const [access, point] = await Promise.all([listAccessForFinding(finding.address), loadPoint(toHex(finding.commitment))]);
    return { finding, access, point };
  }, [id]);

  if (loading && !data) return <Screen><TopBar back title="" /><Spinner label={t("Leyendo el hallazgo")} /></Screen>;
  if (error) return <Screen><TopBar back title="" /><Notice title={t("No se pudo leer el hallazgo")} body={t(error)} action={t("Volver a intentar")} onAction={reload} /></Screen>;
  if (!data) return <Screen><TopBar back title="" /><Notice title={t("No existe el hallazgo N.º {id}", { id })} /></Screen>;

  const { finding: f, access, point } = data;
  const sp = speciesById(f.speciesId);
  const mine = !!account && f.finder.equals(account.publicKey);
  const myRequest = account ? access.find((r) => r.researcher.equals(account.publicKey)) : undefined;
  const pending = access.filter((r) => r.status === "pending");
  const zone = zona(f.cellLatMin, f.cellLonMin);
  const when = fecha(f.createdAt);

  const footer = mine ? null : myRequest ? (
    <Capsule kind="outline" label={myRequest.status === "approved" ? t("Ver el punto que recibiste") : t("Ver tu solicitud")} onPress={() => router.push(`/punto/${myRequest.address.toBase58()}`)} />
  ) : f.status === "verified" ? (
    <Capsule label={t("Pedir el punto exacto")} onPress={() => router.push(`/pedir/${f.id}`)} />
  ) : null;

  return (
    <Screen pad={false} footer={footer}>
      <TopBar back title={t("N.º {id}", { id: f.id })} />
      <View style={{ paddingHorizontal: 24 }}>
        <T v="hero">{t(sp.name)}</T>
        <T v="latin" style={{ marginTop: 4 }}>
          {sp.latin}
        </T>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <StatusTag finding={f} />
          {mine ? <Tag label={t("Tu hallazgo")} /> : null}
        </View>
      </View>
      <View style={{ marginTop: 16 }}>
        <ZoneWindow seed={f.cellId} point={mine && point ? pointInCell(point.latE6, point.lonE6) : undefined} />
      </View>
      <View style={{ paddingHorizontal: 24 }}>
        <ZoneLegend withPoint={mine && !!point} />
        <T v="title" style={{ marginTop: 20 }}>
          {t("Zona {zona}", { zona: zone })}
        </T>
        <T soft style={{ marginTop: 4 }}>
          {mine
            ? point
              ? t("Los demás ven solo el cuadrado. El punto está guardado en este teléfono.")
              : t("El punto de este hallazgo no está en este dispositivo: quedó en el teléfono donde lo registraste.")
            : t("Está en algún lugar de este cuadrado de unos 11 km. El punto exacto lo tiene solo quien lo encontró.")}
        </T>

        <View style={{ marginTop: 20 }}>
          <FindingPhoto photoUri={f.photoUri} speciesId={f.speciesId} />
        </View>
        <T v="bodyS" soft style={{ marginTop: 8 }}>
          {mine
            ? f.status === "pending"
              ? t("Registrado el {fecha} por ti. La especie es una propuesta hasta que dos validadores la confirmen.", { fecha: when })
              : t("Registrado el {fecha} por ti.", { fecha: when })
            : f.status === "pending"
              ? t("Registrado el {fecha} por {quien}. La especie es una propuesta hasta que dos validadores la confirmen.", { fecha: when, quien: shortKey(f.finder) })
              : t("Registrado el {fecha} por {quien}.", { fecha: when, quien: shortKey(f.finder) })}
        </T>

        {mine && pending.length ? (
          <View style={{ marginTop: 24 }}>
            <T v="title">{t("Piden el punto")}</T>
            {pending.map((r, i) => (
              <View key={r.address.toBase58()}>
                {i > 0 ? <Rule /> : null}
                <Row title={shortKey(r.researcher)} subtitle={r.reason} right={<Tag kind="sun" label={t("Por decidir")} />} onPress={() => router.push(`/solicitud/${r.address.toBase58()}`)} />
              </View>
            ))}
          </View>
        ) : null}

        {!mine && f.status !== "verified" && !myRequest ? (
          <T v="bodyS" soft style={{ marginTop: 16 }}>
            {t("El punto se puede pedir cuando el hallazgo esté verificado.")}
          </T>
        ) : null}
        <LinkText label={t("Ver el registro público de este hallazgo")} onPress={() => router.push(`/registro/${f.id}`)} style={{ marginTop: 8 }} />
      </View>
    </Screen>
  );
}
