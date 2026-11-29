// Android/iOS: el motor de JavaScript de React Native no ejecuta WebAssembly, así que
// snarkjs corre en un WebView oculto que carga una página estática (/prover.html).
// El punto y la sal se pasan al WebView dentro del teléfono; la página no los envía a nadie.
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { WEB_ORIGIN } from "@/lib/config";
import { setProver, type ProofResult, type ProverInput } from "@/lib/zk";

type Pending = { resolve: (r: ProofResult) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> };

export function ProverHost() {
  const ref = useRef<WebView>(null);
  const pending = useRef(new Map<number, Pending>());
  const ready = useRef(false);
  const nextId = useRef(1);

  useEffect(() => {
    setProver(
      (input: ProverInput) =>
        new Promise<ProofResult>((resolve, reject) => {
          const id = nextId.current++;
          const timer = setTimeout(() => {
            pending.current.delete(id);
            reject(new Error("Sin conexión: no se pudo cargar el generador de pruebas"));
          }, 90_000);
          pending.current.set(id, { resolve, reject, timer });
          const send = () => ref.current?.postMessage(JSON.stringify({ id, input }));
          if (ready.current) send();
          else {
            const wait = setInterval(() => {
              if (ready.current) {
                clearInterval(wait);
                send();
              } else if (!pending.current.has(id)) clearInterval(wait);
            }, 250);
          }
        }),
    );
    return () => setProver(null);
  }, []);

  const onMessage = (e: WebViewMessageEvent) => {
    const msg = JSON.parse(e.nativeEvent.data);
    if (msg.ready) {
      ready.current = true;
      return;
    }
    const p = pending.current.get(msg.id);
    if (!p) return;
    clearTimeout(p.timer);
    pending.current.delete(msg.id);
    if (msg.error) p.reject(new Error(msg.error));
    else p.resolve({ proof: msg.proof, publicSignals: msg.publicSignals });
  };

  return (
    <View style={{ width: 0, height: 0, overflow: "hidden" }} pointerEvents="none">
      <WebView
        ref={ref}
        source={{ uri: `${WEB_ORIGIN}/prover.html` }}
        originWhitelist={[WEB_ORIGIN]}
        onMessage={onMessage}
        onError={() => (ready.current = false)}
        javaScriptEnabled
        cacheEnabled
      />
    </View>
  );
}
