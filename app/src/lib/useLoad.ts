import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

/** Carga datos al entrar a la pantalla (y cada vez que vuelve a tener foco). */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const d = await fn();
      if (mine === seq.current) {
        setData(d);
        setError(null);
      }
    } catch (e) {
      if (mine === seq.current) setError(friendly(e));
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, deps);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { data, error, loading, reload: load };
}

export function friendly(e: unknown): string {
  const m = String((e as Error)?.message ?? e);
  const low = m.toLowerCase();
  if (low.includes("failed to fetch") || low.includes("network request failed") || low.includes("load failed")) return "Sin conexión. Revisa la señal y vuelve a intentar.";
  if (low.includes("429")) return "La red de pruebas está ocupada. Espera unos segundos y vuelve a intentar.";
  return m;
}

export const fecha = (unixSeconds: number) =>
  new Date(unixSeconds * 1000).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" });
