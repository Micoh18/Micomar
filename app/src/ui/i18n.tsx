// Idiomas de la interfaz: español (origen), inglés y francés.
// La clave de cada texto es el propio texto en español; si falta una traducción se muestra el español.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { cellLabel, formatPoint } from "@/lib/geo";
import { EN, FR } from "./i18n.dict";

export type Lang = "es" | "en" | "fr";
/** Cada idioma se nombra en su propio idioma, para que lo reconozca quien lo busca. */
export const LANGS: { code: Lang; name: string }[] = [
  { code: "es", name: "Español" },
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
];

const KEY = "micomar.idioma";
const DICT: Record<Lang, Record<string, string> | null> = { es: null, en: EN, fr: FR };
const LOCALE: Record<Lang, string> = { es: "es-CL", en: "en-GB", fr: "fr-FR" };
const isLang = (v: unknown): v is Lang => v === "es" || v === "en" || v === "fr";

/** Idioma inicial: el del dispositivo si es inglés o francés; si no, español. */
function deviceLang(): Lang {
  try {
    const l = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase();
    if (l.startsWith("en")) return "en";
    if (l.startsWith("fr")) return "fr";
  } catch {
    // Sin Intl se queda en español.
  }
  return "es";
}

let lang: Lang = deviceLang();
let chosen = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const getLang = () => lang;

AsyncStorage.getItem(KEY)
  .then((v) => {
    // Si la persona ya eligió en esta sesión, su elección manda sobre lo guardado.
    if (!chosen && isLang(v) && v !== lang) {
      lang = v;
      listeners.forEach((fn) => fn());
    }
  })
  .catch(() => {});

export function setLang(next: Lang) {
  chosen = true;
  if (next === lang) return;
  lang = next;
  listeners.forEach((fn) => fn());
  AsyncStorage.setItem(KEY, next).catch(() => {});
}

export type Params = Record<string, string | number | bigint>;

/** Traduce un texto escrito en español. Los {marcadores} se reemplazan con `params`. */
export function translate(es: string, params?: Params): string {
  const src = DICT[lang]?.[es] ?? es;
  return params ? src.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m)) : src;
}

/** `const t = useT()` en cada componente: lo vuelve a dibujar cuando cambia el idioma. */
export function useT() {
  useSyncExternalStore(subscribe, getLang, getLang);
  return translate;
}

export function useLang(): [Lang, (l: Lang) => void] {
  return [useSyncExternalStore(subscribe, getLang, getLang), setLang];
}

/** Marca un texto en español que se traduce más tarde con `t(variable)` (constantes fuera de un componente). */
export const k = (es: string) => es;

export const locale = () => LOCALE[lang];

export const fecha = (unixSeconds: number) => new Date(unixSeconds * 1000).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });

// En inglés el decimal va con punto y el oeste es W; en francés coincide con el español (coma, O de «ouest»).
const geo = (s: string) => (lang === "en" ? s.replace(/,/g, ".").replace(/°O/g, "°W") : s);
/** Nombre de la zona, como `cellLabel`, en el formato del idioma. */
export const zona = (cellLatMin: number, cellLonMin: number) => geo(cellLabel(cellLatMin, cellLonMin));
/** Punto exacto, como `formatPoint`, en el formato del idioma. */
export const punto = (latE6: number, lonE6: number) => geo(formatPoint(latE6, lonE6));
