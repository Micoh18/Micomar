// Android/iOS: el motor de JavaScript de React Native no ejecuta WebAssembly, así que
// snarkjs corre en un WebView oculto que carga una página estática (/prover.html).
// El punto y la sal se pasan al WebView dentro del teléfono; la página no los envía a nadie.
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { WEB_ORIGIN } from "@/lib/config";
import { setProver, type ProofResult, type ProverInput } from "@/lib/zk";

type Pending = {
  input: ProverInput;
  sent: boolean;
  resolve: (r: ProofResult) => void;
  reject: (e: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

const TIMEOUT_MS = 90_000;
const NO_LOAD = "Sin conexión: no se pudo cargar el generador de pruebas";
const NO_PROOF = "No se pudo generar la prueba";

export function ProverHost() {
  const ref = useRef<WebView>(null);
  const pending = useRef(new Map<number, Pending>());
  const ready = useRef(false);
  const failed = useRef(false);
  const nextId = useRef(1);

  const send = (id: number, p: Pending) => {
    p.sent = true;
    ref.current?.postMessage(JSON.stringify({ id, input: p.input }));
  };

  const rejectAll = (message: string) => {
    for (const p of pending.current.values()) {
      clearTimeout(p.timer);
      p.reject(new Error(message));
    }
    pending.current.clear();
  };

  useEffect(() => {
    setProver(
      (input: ProverInput) =>
        new Promise<ProofResult>((resolve, reject) => {
          const id = nextId.current++;
          const timer = setTimeout(() => {
            const p = pending.current.get(id);
            pending.current.delete(id);
            reject(new Error(p?.sent ? "La prueba tardó demasiado. Inténtalo de nuevo." : NO_LOAD));
          }, TIMEOUT_MS);
          const p: Pending = { input, sent: false, resolve, reject, timer };
          pending.current.set(id, p);
          if (ready.current) send(id, p);
          else if (failed.current) {
            // La carga anterior falló (por ejemplo, sin señal al abrir la app): se reintenta.
            failed.current = false;
            ref.current?.reload();
          }
          // Si la página todavía está cargando, la solicitud sale cuando avise que está lista.
        }),
    );
    return () => {
      setProver(null);
      rejectAll(NO_PROOF);
    };
  }, []);

  const onMessage = (e: WebViewMessageEvent) => {
    let msg: any;
    try {
      msg = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (msg?.ready) {
      // También llega después de una recarga: lo que estaba pendiente se envía (de nuevo).
      ready.current = true;
      failed.current = false;
      pending.current.forEach((p, id) => send(id, p));
      return;
    }
    const p = pending.current.get(msg?.id);
    if (!p) return;
    clearTimeout(p.timer);
    pending.current.delete(msg.id);
    if (msg.error) p.reject(new Error(msg.error));
    else p.resolve({ proof: msg.proof, publicSignals: msg.publicSignals });
  };

  const onLoadFailed = () => {
    ready.current = false;
    failed.current = true;
    rejectAll(NO_LOAD);
  };

  // El sistema puede matar el proceso del WebView si falta memoria: hay que recargarlo.
  const onProcessGone = () => {
    ready.current = false;
    rejectAll(NO_PROOF);
    ref.current?.reload();
  };

  return (
    // Con tamaño 0 la página queda como «no visible» y el WebView puede frenar sus temporizadores.
    <View style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }}>
      <WebView
        ref={ref}
        source={{ uri: `${WEB_ORIGIN}/prover.html` }}
        originWhitelist={[WEB_ORIGIN]}
        onMessage={onMessage}
        onError={onLoadFailed}
        onHttpError={onLoadFailed}
        onRenderProcessGone={onProcessGone}
        onContentProcessDidTerminate={onProcessGone}
        javaScriptEnabled
        cacheEnabled
      />
    </View>
  );
}
