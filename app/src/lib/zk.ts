// Compromiso Poseidon y formato de la prueba. La prueba Groth16 se genera en ProverHost.
import "@/polyfills";
import { poseidon3 } from "poseidon-lite";
import { cellOf } from "./geo";

export type Groth16Proof = { pi_a: string[]; pi_b: string[][]; pi_c: string[] };
export type ProofResult = { proof: Groth16Proof; publicSignals: string[] };
export type ProverInput = {
  lat: string;
  lon: string;
  salt: string;
  commitment: string;
  cellLatMin: string;
  cellLonMin: string;
};

/** Sal aleatoria de 31 bytes: siempre menor que el módulo del campo BN254. */
export function newSalt(): bigint {
  const b = new Uint8Array(31);
  crypto.getRandomValues(b);
  return BigInt("0x" + toHex(b));
}

export const commitmentOf = (latE6: number, lonE6: number, salt: bigint): bigint =>
  poseidon3([BigInt(latE6), BigInt(lonE6), salt]);

export function proverInput(latE6: number, lonE6: number, salt: bigint): ProverInput {
  const { cellLatMin, cellLonMin } = cellOf(latE6, lonE6);
  return {
    lat: String(latE6),
    lon: String(lonE6),
    salt: salt.toString(),
    commitment: commitmentOf(latE6, lonE6, salt).toString(),
    cellLatMin: String(cellLatMin),
    cellLonMin: String(cellLonMin),
  };
}

export const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
export const fromHex = (h: string) => Uint8Array.from(h.match(/.{2}/g) ?? [], (x) => parseInt(x, 16));

export function toBe32(x: bigint | string): Uint8Array {
  const hex = BigInt(x).toString(16).padStart(64, "0");
  if (hex.length > 64) throw new Error("Valor mayor a 32 bytes");
  return fromHex(hex);
}

/**
 * Prueba de snarkjs → 256 bytes para groth16-solana: A (el programa la niega),
 * B con c1 antes que c0, y C. Todo big-endian.
 */
export function proofToBytes(proof: Groth16Proof): Uint8Array {
  const parts = [
    proof.pi_a[0],
    proof.pi_a[1],
    proof.pi_b[0][1],
    proof.pi_b[0][0],
    proof.pi_b[1][1],
    proof.pi_b[1][0],
    proof.pi_c[0],
    proof.pi_c[1],
  ].map(toBe32);
  const out = new Uint8Array(256);
  parts.forEach((p, i) => out.set(p, i * 32));
  return out;
}

// El host de la prueba (web o WebView) se registra aquí al montarse.
type Prover = (input: ProverInput) => Promise<ProofResult>;
let prover: Prover | null = null;
export const setProver = (p: Prover | null) => {
  prover = p;
};
export async function prove(input: ProverInput): Promise<ProofResult> {
  if (!prover) throw new Error("El generador de pruebas todavía no está listo");
  return prover(input);
}
