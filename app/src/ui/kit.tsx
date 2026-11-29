import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { createContext, useContext, useState, type ComponentProps, type ReactNode } from "react";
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
import { LANGS, useLang, useT } from "./i18n";
import { C, S, TYPE, type TypeVariant } from "./theme";

export type IconName = ComponentProps<typeof MaterialIcons>["name"];
export const Icon = ({ name, size = 24, color = C.ink }: { name: IconName; size?: number; color?: string }) => (
  <MaterialIcons name={name} size={size} color={color} />
);

export function T({ v = "body", soft, style, ...rest }: TextProps & { v?: TypeVariant; soft?: boolean }) {
  return <Text {...rest} style={[TYPE[v], soft && { color: C.inkSoft }, style]} />;
}

/** Tinta al 14 %: onda de Android al tocar filas e iconos. */
const RIPPLE = { color: "rgba(44,46,42,0.14)" };
/** La pantalla avisa a la barra superior si ya aplicó el margen lateral, para que la flecha quede en el borde. */
const PadCtx = createContext(false);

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
        <PadCtx.Provider value={pad}>
          {scroll ? (
            <ScrollView contentContainerStyle={[inner, { paddingBottom: 24 }]} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          ) : (
            <View style={[{ flex: 1 }, inner]}>{children}</View>
          )}
        </PadCtx.Provider>
        {footer ? <View style={st.footer}>{footer}</View> : null}
      </View>
    </SafeAreaView>
  );
}

export function TopBar({ title, back, close, large, right }: { title?: string; back?: boolean; close?: boolean; large?: boolean; right?: ReactNode }) {
  const padded = useContext(PadCtx);
  const t = useT();
  const nav = back || close;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <View style={[st.topBar, !nav && { paddingLeft: S.margin }, padded && { marginHorizontal: -S.margin }]}>
      {nav ? <IconButton name={close ? "close" : "arrow-back"} label={close ? t("Cerrar") : t("Volver")} onPress={goBack} /> : null}
      {title ? (
        <T v={large ? "headline" : "title"} style={{ flex: 1 }} numberOfLines={1} accessibilityRole="header">
          {title}
        </T>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      {right}
    </View>
  );
}

export function IconButton({ name, label, onPress, disabled }: { name: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      android_ripple={{ ...RIPPLE, borderless: true, radius: 24 }}
      style={({ pressed }) => [st.iconBtn, pressed && st.pressed, disabled && { opacity: 0.45 }]}
    >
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
        pressed && { transform: [{ translateY: 1 }], opacity: 0.85 },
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
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed }) => [st.link, style, pressed && st.pressed]}>
      <T v="label" style={{ textDecorationLine: "underline" }}>
        {label}
      </T>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }} style={({ pressed }) => [st.chipHit, pressed && st.pressed]}>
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
  below,
  onPress,
}: {
  title: string;
  subtitle?: string;
  latin?: string;
  left?: ReactNode;
  right?: ReactNode;
  /** Va bajo el texto (por ejemplo, la etiqueta de estado) para no quitarle ancho al título. */
  below?: ReactNode;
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
        {below ? <View style={{ marginTop: 6, marginBottom: 2 }}>{below}</View> : null}
      </View>
      {right}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" android_ripple={RIPPLE} style={({ pressed }) => pressed && st.pressed}>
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
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ marginTop: 24 }}>
      <T v="labelS" style={st.fieldLabel}>
        {label}
      </T>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        maxLength={maxLength}
        accessibilityLabel={label}
        accessibilityHint={helper}
        placeholderTextColor={C.inkSoft}
        cursorColor={C.ink}
        selectionColor={C.sun}
        autoCapitalize={mono ? "none" : "sentences"}
        autoCorrect={!mono}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        // Con foco el trazo pasa de 2 a 3 px; el relleno compensa para que nada se mueva.
        style={[st.field, (mono ? TYPE.data : TYPE.body) as TextStyle, multiline && { minHeight: 112, textAlignVertical: "top" }, focused && st.fieldFocus]}
      />
      {helper ? (
        <T v="bodyS" soft style={{ marginTop: 4 }}>
          {helper}
        </T>
      ) : null}
    </View>
  );
}

/** Aviso de problema: icono y tinta. Nunca coral ni rojo (el rojo es solo de «Borrar datos»). */
export function Problem({ text, style }: { text: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: "row", gap: 8, marginTop: 16 }, style]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon name="error-outline" size={20} />
      <T v="bodyS" style={{ flex: 1 }}>
        {text}
      </T>
    </View>
  );
}

export function Spinner({ label }: { label?: string }) {
  const t = useT();
  return (
    <View style={{ alignItems: "center", paddingVertical: 32, gap: 12 }} accessible accessibilityRole="progressbar" accessibilityLabel={label ?? t("Cargando")}>
      <ActivityIndicator size="large" color={C.ink} />
      {label ? (
        <T v="bodyS" soft>
          {label}
        </T>
      ) : null}
    </View>
  );
}

/** Selector de idioma: chips de filtro, uno por idioma, cada uno escrito en su propio idioma. */
export function LangPicker({ style }: { style?: StyleProp<ViewStyle> }) {
  const [lang, setLang] = useLang();
  const t = useT();
  return (
    <View style={[{ flexDirection: "row", flexWrap: "wrap", columnGap: 8 }, style]} accessibilityRole="radiogroup" accessibilityLabel={t("Idioma")}>
      {LANGS.map((l) => (
        <Chip key={l.code} label={l.name} selected={lang === l.code} onPress={() => setLang(l.code)} />
      ))}
    </View>
  );
}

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
  const t = useT();
  const url = localBase64 ? `data:image/jpeg;base64,${localBase64}` : photoUri ? photoUrl(photoUri) : null;
  if (url) {
    return <Image source={{ uri: url }} style={[st.photo, { height }]} resizeMode="cover" accessibilityLabel={t("Foto del hallazgo: {especie}", { especie: t(speciesById(speciesId).name) })} />;
  }
  return (
    <View style={[st.photo, st.photoEmpty, { height }]}>
      <Hongo speciesId={speciesId} size={Math.min(height - 48, 180)} />
      <T v="labelS" soft>
        {t("Ilustración de la especie · sin foto")}
      </T>
    </View>
  );
}

export const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.water },
  column: { flex: 1, width: "100%", maxWidth: S.maxWidth, alignSelf: "center" },
  footer: { paddingHorizontal: S.margin, paddingTop: 12, paddingBottom: 16, gap: 12 },
  topBar: { minHeight: 64, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 4 },
  iconBtn: { width: S.touch, height: S.touch, alignItems: "center", justifyContent: "center" },
  // minHeight y no height: con la letra del sistema agrandada el control crece en vez de cortar el texto.
  capsule: { minHeight: 56, borderRadius: 28, flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 24, paddingRight: 8, paddingVertical: 8 },
  pressed: { opacity: 0.6 },
  knob: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  link: { minHeight: S.touch, justifyContent: "center", alignSelf: "flex-start" },
  chipHit: { minHeight: S.touch, justifyContent: "center" },
  chip: { minHeight: 32, borderRadius: 8, borderWidth: 1, borderColor: C.ink, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.water },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 2, minHeight: 24, borderRadius: 12, borderWidth: 1.5, borderColor: C.ink },
  row: { minHeight: S.row, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  fieldLabel: { position: "absolute", top: -8, left: 12, zIndex: 1, backgroundColor: C.water, paddingHorizontal: 4 },
  fieldFocus: { borderWidth: 3, paddingHorizontal: 15, paddingVertical: 13 },
  field: { borderWidth: 2, borderColor: C.ink, borderRadius: 4, paddingHorizontal: 16, paddingVertical: 14, minHeight: 56, backgroundColor: C.water },
  snack: { backgroundColor: C.ink, borderRadius: 4, minHeight: 48, paddingLeft: 16, paddingRight: 4, flexDirection: "row", alignItems: "center" },
  snackAction: { minHeight: 48, paddingHorizontal: 12, justifyContent: "center" },
  photo: { width: "100%", borderWidth: 2, borderColor: C.ink, backgroundColor: C.water },
  photoEmpty: { alignItems: "center", justifyContent: "center", gap: 4 },
});
