import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ComponentProps, ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";
import { HONGOS } from "@/lib/hongos";
import { photoUrl } from "@/lib/photos";
import { speciesById } from "@/lib/species";
import { C, S, TYPE, type TypeVariant } from "./theme";

export type IconName = ComponentProps<typeof MaterialIcons>["name"];
export const Icon = ({ name, size = 24, color = C.ink }: { name: IconName; size?: number; color?: string }) => (
  <MaterialIcons name={name} size={size} color={color} />
);

export function T({ v = "body", soft, style, ...rest }: TextProps & { v?: TypeVariant; soft?: boolean }) {
  return <Text {...rest} style={[TYPE[v], soft && { color: C.inkSoft }, style]} />;
}

/** Pantalla base: fondo crema, columna de ancho de teléfono (también en web). */
export function Screen({
  children,
  scroll = true,
  footer,
  pad = true,
  edges = ["top", "bottom"],
}: {
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
  pad?: boolean;
  edges?: ("top" | "bottom")[];
}) {
  const inner = pad ? { paddingHorizontal: S.margin } : null;
  return (
    <SafeAreaView style={st.safe} edges={edges}>
      <View style={st.column}>
        {scroll ? (
          <ScrollView contentContainerStyle={[inner, { paddingBottom: 24 }]} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, inner]}>{children}</View>
        )}
        {footer ? <View style={st.footer}>{footer}</View> : null}
      </View>
    </SafeAreaView>
  );
}

export function TopBar({ title, back, close, large, right }: { title?: string; back?: boolean; close?: boolean; large?: boolean; right?: ReactNode }) {
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <View style={st.topBar}>
      {back || close ? (
        <Pressable onPress={goBack} style={st.iconBtn} accessibilityRole="button" accessibilityLabel={close ? "Cerrar" : "Volver"}>
          <Icon name={close ? "close" : "arrow-back"} />
        </Pressable>
      ) : null}
      <T v={large ? "headline" : "title"} style={{ flex: 1 }} numberOfLines={1} accessibilityRole="header">
        {title}
      </T>
      {right}
    </View>
  );
}

export function IconButton({ name, label, onPress }: { name: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={st.iconBtn} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={name} />
    </Pressable>
  );
}

type CapsuleKind = "action" | "private" | "outline" | "forest";
const CAPSULE_FILL: Record<CapsuleKind, string> = { action: C.sun, private: C.coral, outline: C.water, forest: C.land };

/** La Cápsula: control principal, con perilla de tinta al final. */
export function Capsule({
  label,
  kind = "action",
  onPress,
  disabled,
  busy,
  icon = "arrow-forward",
}: {
  label: string;
  kind?: CapsuleKind;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  icon?: IconName;
}) {
  const off = disabled || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      style={({ pressed }) => [
        st.capsule,
        { backgroundColor: CAPSULE_FILL[kind] },
        kind === "outline" && { borderWidth: 2, borderColor: C.ink },
        pressed && { transform: [{ translateY: 1 }], opacity: 0.9 },
        disabled && { opacity: 0.45 },
      ]}
    >
      <T v="label" style={{ flex: 1 }}>
        {label}
      </T>
      <View style={st.knob}>{busy ? <ActivityIndicator color={CAPSULE_FILL[kind]} /> : <Icon name={icon} size={20} color={CAPSULE_FILL[kind]} />}</View>
    </Pressable>
  );
}

export function LinkText({ label, onPress, style }: { label: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={[st.link, style]}>
      <T v="label" style={{ textDecorationLine: "underline" }}>
        {label}
      </T>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }} style={st.chipHit}>
      <View style={[st.chip, selected && { backgroundColor: C.ink }]}>
        {selected ? <Icon name="check" size={16} color={C.water} /> : null}
        <T v="label" style={selected && { color: C.water }}>
          {label}
        </T>
      </View>
    </Pressable>
  );
}

export function Tag({ label, kind = "outline", icon }: { label: string; kind?: "ink" | "outline" | "sun"; icon?: IconName }) {
  const fg = kind === "ink" ? C.water : C.ink;
  return (
    <View style={[st.tag, kind === "ink" && { backgroundColor: C.ink }, kind === "sun" && { backgroundColor: C.sun }, kind === "outline" && { backgroundColor: C.water }]}>
      {icon ? <Icon name={icon} size={14} color={fg} /> : null}
      <T v="labelS" style={{ color: fg }}>
        {label}
      </T>
    </View>
  );
}

export const Rule = () => <View style={{ height: 1, backgroundColor: C.ink }} />;

export function Row({
  title,
  subtitle,
  latin,
  left,
  right,
  onPress,
}: {
  title: string;
  subtitle?: string;
  latin?: string;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
}) {
  const body = (
    <View style={st.row}>
      {left}
      <View style={{ flex: 1 }}>
        <T v="label">{title}</T>
        {latin ? <T v="latin">{latin}</T> : null}
        {subtitle ? (
          <T v="bodyS" soft>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button">
      {body}
    </Pressable>
  ) : (
    body
  );
}

export function Field({
  label,
  value,
  onChangeText,
  multiline,
  maxLength,
  helper,
  mono,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  multiline?: boolean;
  maxLength?: number;
  helper?: string;
  mono?: boolean;
}) {
  return (
    <View style={{ marginTop: 16 }}>
      <T v="labelS" style={st.fieldLabel}>
        {label}
      </T>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        maxLength={maxLength}
        accessibilityLabel={label}
        placeholderTextColor={C.inkSoft}
        autoCapitalize={mono ? "none" : "sentences"}
        autoCorrect={!mono}
        style={[st.field, (mono ? TYPE.data : TYPE.body) as TextStyle, multiline && { minHeight: 112, textAlignVertical: "top" }]}
      />
      {helper ? (
        <T v="bodyS" soft style={{ marginTop: 4 }}>
          {helper}
        </T>
      ) : null}
    </View>
  );
}

export const Spinner = ({ label }: { label?: string }) => (
  <View style={{ alignItems: "center", paddingVertical: 32, gap: 12 }} accessibilityRole="progressbar">
    <ActivityIndicator size="large" color={C.ink} />
    {label ? (
      <T v="bodyS" soft>
        {label}
      </T>
    ) : null}
  </View>
);

/** Estado vacío o de error, con una salida. */
export function Notice({ title, body, action, onAction }: { title: string; body?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ paddingVertical: 32, gap: 8 }}>
      <T v="title">{title}</T>
      {body ? <T soft>{body}</T> : null}
      {action && onAction ? <LinkText label={action} onPress={onAction} /> : null}
    </View>
  );
}

export function Snackbar({ text, action, onAction }: { text: string; action?: string; onAction?: () => void }) {
  return (
    <View style={st.snack} accessibilityLiveRegion="polite">
      <T v="bodyS" style={{ color: C.water, flex: 1 }}>
        {text}
      </T>
      {action && onAction ? (
        <Pressable onPress={onAction} style={st.snackAction} accessibilityRole="button">
          <T v="label" style={{ color: C.sun }}>
            {action}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Ilustración de trazo de la especie (de ejemplo, mientras no haya fotos propias). */
export function Hongo({ speciesId, size = 96 }: { speciesId: number; size?: number }) {
  const xml = HONGOS[speciesById(speciesId).key];
  if (!xml) return <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}><Icon name="help-outline" size={size / 3} /></View>;
  // El View asegura que la ilustración quede sobre fondos posicionados (insignias).
  return (
    <View style={{ width: size, height: size }}>
      <SvgXml xml={xml} width={size} height={size} />
    </View>
  );
}

/** Foto del hallazgo si existe; si no, la ilustración de la especie marcada como tal. */
export function FindingPhoto({ photoUri, localBase64, speciesId, height = 220 }: { photoUri?: string; localBase64?: string; speciesId: number; height?: number }) {
  const url = localBase64 ? `data:image/jpeg;base64,${localBase64}` : photoUri ? photoUrl(photoUri) : null;
  if (url) {
    return <Image source={{ uri: url }} style={[st.photo, { height }]} resizeMode="cover" accessibilityLabel={`Foto del hallazgo: ${speciesById(speciesId).name}`} />;
  }
  return (
    <View style={[st.photo, st.photoEmpty, { height }]}>
      <Hongo speciesId={speciesId} size={Math.min(height - 48, 180)} />
      <T v="labelS" soft>
        Ilustración de la especie · sin foto
      </T>
    </View>
  );
}

export const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.water },
  column: { flex: 1, width: "100%", maxWidth: S.maxWidth, alignSelf: "center" },
  footer: { paddingHorizontal: S.margin, paddingTop: 12, paddingBottom: 16, gap: 12 },
  topBar: { height: 64, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 4 },
  iconBtn: { width: S.touch, height: S.touch, alignItems: "center", justifyContent: "center" },
  capsule: { height: 56, borderRadius: 28, flexDirection: "row", alignItems: "center", paddingLeft: 24, paddingRight: 8 },
  knob: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  link: { minHeight: S.touch, justifyContent: "center", alignSelf: "flex-start" },
  chipHit: { minHeight: S.touch, justifyContent: "center" },
  chip: { height: 32, borderRadius: 8, borderWidth: 1, borderColor: C.ink, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.water },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingHorizontal: 10, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: C.ink },
  row: { minHeight: S.row, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  fieldLabel: { position: "absolute", top: -8, left: 12, zIndex: 1, backgroundColor: C.water, paddingHorizontal: 4 },
  field: { borderWidth: 2, borderColor: C.ink, borderRadius: 4, paddingHorizontal: 16, paddingVertical: 14, minHeight: 56, backgroundColor: C.water },
  snack: { backgroundColor: C.ink, borderRadius: 4, minHeight: 48, paddingLeft: 16, paddingRight: 4, flexDirection: "row", alignItems: "center" },
  snackAction: { minHeight: 48, paddingHorizontal: 12, justifyContent: "center" },
  photo: { width: "100%", borderWidth: 2, borderColor: C.ink, backgroundColor: C.water },
  photoEmpty: { alignItems: "center", justifyContent: "center", gap: 4 },
});
