import "@/polyfills";
import { Roboto_400Regular, Roboto_400Regular_Italic, Roboto_500Medium } from "@expo-google-fonts/roboto";
import { RobotoMono_400Regular } from "@expo-google-fonts/roboto-mono";
import { SchibstedGrotesk_700Bold } from "@expo-google-fonts/schibsted-grotesk";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform, View, useWindowDimensions } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AccountProvider } from "@/lib/account";
import { locale, useLang, useT } from "@/ui/i18n";
import { T } from "@/ui/kit";
import { ProverHost } from "@/ui/ProverHost";
import { C, S } from "@/ui/theme";

// Lo que el navegador dibuja por su cuenta también es del sistema: foco de teclado en tinta,
// selección en sol, barras de desplazamiento en tinta sobre crema.
const WEB_CSS = `
:focus-visible{outline:3px solid ${C.ink} !important;outline-offset:2px !important}
::selection{background:${C.sun};color:${C.ink}}
input,textarea{caret-color:${C.ink}}
html{scrollbar-color:${C.ink} ${C.water};background:${C.water}}
`;

/** Desde este ancho la app deja de ocupar toda la ventana y se enmarca como una hoja sobre el bosque. */
const FRAMED = S.maxWidth + 48;
/** Desde este ancho cabe además el rótulo que explica qué se está viendo. */
const DESK = 1024;

/** Rótulo de escritorio: tinta sobre bosque, abajo a la izquierda, como la cartela de un mapa impreso. */
function DeskLabel() {
  const t = useT();
  return (
    <View style={{ width: 400, paddingHorizontal: 48, paddingBottom: 48, justifyContent: "flex-end" }}>
      <T v="headline" accessibilityRole="header">
        Micomar
      </T>
      <T v="display" style={{ marginTop: 16 }}>
        {t("Un mapa de hongos que nunca marca el lugar exacto.")}
      </T>
      <T style={{ marginTop: 16 }}>{t("Versión de demostración en la red de pruebas de Solana. Está hecha para el teléfono; aquí se muestra en una columna de ese ancho.")}</T>
    </View>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SchibstedGrotesk_700Bold,
    Roboto_400Regular,
    Roboto_400Regular_Italic,
    Roboto_500Medium,
    RobotoMono_400Regular,
  });
  const { width } = useWindowDimensions();
  const framed = width >= FRAMED;
  const [lang] = useLang();

  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") document.documentElement.lang = locale();
  }, [lang]);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    if (document.getElementById("micomar-css")) return;
    const el = document.createElement("style");
    el.id = "micomar-css";
    el.textContent = WEB_CSS;
    document.head.appendChild(el);
  }, []);

  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: C.water }} />;
  return (
    <SafeAreaProvider>
      <AccountProvider>
        <StatusBar style="dark" />
        <View style={{ flex: 1, flexDirection: "row", justifyContent: "center", backgroundColor: framed ? C.land : C.water }}>
          {width >= DESK ? <DeskLabel /> : null}
          <View style={[{ flex: 1, maxWidth: framed ? S.maxWidth : undefined, backgroundColor: C.water }, framed && { borderLeftWidth: 2, borderRightWidth: 2, borderColor: C.ink }]}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.water } }} />
          </View>
        </View>
        <ProverHost />
      </AccountProvider>
    </SafeAreaProvider>
  );
}
