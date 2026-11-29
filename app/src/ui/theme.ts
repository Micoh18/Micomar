// Tokens de DESIGN.md: «mapa guía de parque».
import type { TextStyle } from "react-native";

export const C = {
  land: "#8ED462",
  water: "#F5F1E4",
  ink: "#2C2E2A",
  inkSoft: "#4A4D45",
  sun: "#F5E211",
  coral: "#FF705D",
  pond: "#4FA6E3",
  rule: "#D8D2BF",
  danger: "#B3261E",
};

export const F = {
  display: "SchibstedGrotesk_700Bold",
  body: "Roboto_400Regular",
  italic: "Roboto_400Regular_Italic",
  medium: "Roboto_500Medium",
  mono: "RobotoMono_400Regular",
};

export const TYPE = {
  hero: { fontFamily: F.display, fontSize: 52, lineHeight: 50, letterSpacing: -2.08, color: C.ink },
  display: { fontFamily: F.display, fontSize: 44, lineHeight: 42, letterSpacing: -1.76, color: C.ink },
  headline: { fontFamily: F.display, fontSize: 28, lineHeight: 30, letterSpacing: -0.84, color: C.ink },
  title: { fontFamily: F.display, fontSize: 20, lineHeight: 24, letterSpacing: -0.4, color: C.ink },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 24, color: C.ink },
  bodyS: { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.ink },
  latin: { fontFamily: F.italic, fontSize: 14, lineHeight: 20, color: C.inkSoft },
  label: { fontFamily: F.medium, fontSize: 14, lineHeight: 20, color: C.ink },
  labelS: { fontFamily: F.medium, fontSize: 12, lineHeight: 16, color: C.ink },
  data: { fontFamily: F.mono, fontSize: 13, lineHeight: 18, color: C.ink },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof TYPE;

export const S = { margin: 24, touch: 48, row: 56, maxWidth: 480 };
