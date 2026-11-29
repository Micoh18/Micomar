// Navegación Material 3: tres destinos. El indicador activo es tinta con icono crema.
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Redirect, Tabs } from "expo-router";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAccount } from "@/lib/account";
import { k, useT } from "@/ui/i18n";
import { Icon, T, type IconName } from "@/ui/kit";
import { C, S } from "@/ui/theme";

const DEST: Record<string, { label: string; icon: IconName }> = {
  mapa: { label: k("Mapa"), icon: "map" },
  hallazgos: { label: k("Mis hallazgos"), icon: "collections-bookmark" },
  validar: { label: k("Validar"), icon: "fact-check" },
};

function NavBar({ state, navigation }: BottomTabBarProps) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: C.water, borderTopWidth: 2, borderTopColor: C.ink, paddingBottom: insets.bottom }}>
      <View style={{ height: 80, flexDirection: "row", width: "100%", maxWidth: S.maxWidth, alignSelf: "center" }} accessibilityRole="tablist">
        {state.routes.map((route, i) => {
          const d = DEST[route.name];
          if (!d) return null;
          const active = state.index === i;
          return (
            <Pressable
              key={route.key}
              onPress={() => navigation.navigate(route.name)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t(d.label)}
              android_ripple={{ color: "rgba(44,46,42,0.14)", borderless: true, radius: 48 }}
              style={({ pressed }) => ({ flex: 1, alignItems: "center", justifyContent: "center", gap: 4, opacity: pressed ? 0.6 : 1 })}
            >
              <View style={{ width: 64, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: active ? C.ink : "transparent" }}>
                <Icon name={d.icon} color={active ? C.water : C.ink} />
              </View>
              <T v="labelS">{t(d.label)}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { ready, account } = useAccount();
  if (ready && !account) return <Redirect href="/bienvenida" />;
  return (
    <Tabs tabBar={(p) => <NavBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.water } }}>
      <Tabs.Screen name="mapa" />
      <Tabs.Screen name="hallazgos" />
      <Tabs.Screen name="validar" />
    </Tabs>
  );
}
