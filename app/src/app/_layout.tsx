import "@/polyfills";
import { Roboto_400Regular, Roboto_400Regular_Italic, Roboto_500Medium } from "@expo-google-fonts/roboto";
import { RobotoMono_400Regular } from "@expo-google-fonts/roboto-mono";
import { SchibstedGrotesk_700Bold } from "@expo-google-fonts/schibsted-grotesk";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AccountProvider } from "@/lib/account";
import { ProverHost } from "@/ui/ProverHost";
import { C } from "@/ui/theme";

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SchibstedGrotesk_700Bold,
    Roboto_400Regular,
    Roboto_400Regular_Italic,
    Roboto_500Medium,
    RobotoMono_400Regular,
  });
  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: C.water }} />;
  return (
    <SafeAreaProvider>
      <AccountProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.water } }} />
        <ProverHost />
      </AccountProvider>
    </SafeAreaProvider>
  );
}
