// Web: snarkjs corre en la misma página. El punto y la sal no salen del navegador:
// /zk/* son archivos estáticos (motor, circuito y clave de prueba).
import { useEffect } from "react";
import { setProver, type ProofResult, type ProverInput } from "@/lib/zk";

let loading: Promise<any> | null = null;
function loadSnarkjs(): Promise<any> {
  const w = window as any;
  if (w.snarkjs) return Promise.resolve(w.snarkjs);
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "/zk/snarkjs.min.js";
    s.onload = () => resolve(w.snarkjs);
    s.onerror = () => {
      loading = null;
      reject(new Error("Sin conexión: no se pudo cargar el generador de pruebas"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

async function proveWeb(input: ProverInput): Promise<ProofResult> {
  const snarkjs = await loadSnarkjs();
  return snarkjs.groth16.fullProve(input, "/zk/in_cell.wasm", "/zk/in_cell_final.zkey");
}

export function ProverHost() {
  useEffect(() => {
    setProver(proveWeb);
    return () => setProver(null);
  }, []);
  return null;
}
