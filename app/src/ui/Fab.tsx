import { router } from "expo-router";
import { Pressable } from "react-native";
import { useT } from "@/ui/i18n";
import { Icon, T } from "./kit";
import { C } from "./theme";

/** FAB extendido «Registrar»: sol con trazo de tinta, sobre la barra de navegación. */
export function FabRegistrar() {
  const t = useT();
  return (
    <Pressable
      onPress={() => router.push("/registrar")}
      accessibilityRole="button"
      accessibilityLabel={t("Registrar un hallazgo")}
      style={({ pressed }) => ({
        position: "absolute",
        right: 16,
        bottom: 16,
        height: 56,
        paddingHorizontal: 20,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: C.ink,
        backgroundColor: C.sun,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        transform: [{ translateY: pressed ? 1 : 0 }],
      })}
    >
      <Icon name="add" />
      <T v="label">{t("Registrar")}</T>
    </Pressable>
  );
}
