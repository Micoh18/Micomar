// Utilidades compartidas: codificación de coordenadas, celdas y compromiso.
// La app usa exactamente la misma lógica (ver app/src/zk).
import { buildPoseidon } from "circomlibjs";
import { randomBytes } from "node:crypto";

export const CELL = 100_000; // 0,1° en microgrados (~11 km de latitud)
export const BN254_R =
  21888242871839275222246405745257275088548364400416034343698204186575808495617n;

export function encodeLatLon(lat, lon) {
  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) throw new Error("coordenadas fuera de rango");
  return { latE6: Math.round((lat + 90) * 1e6), lonE6: Math.round((lon + 180) * 1e6) };
}

export function cellOf(latE6, lonE6, cell = CELL) {
  const cellLatMin = Math.floor(latE6 / cell) * cell;
  const cellLonMin = Math.floor(lonE6 / cell) * cell;
  const cellId = (cellLatMin / cell) * 3600 + cellLonMin / cell;
  return { cellLatMin, cellLonMin, cellId };
}

/** Sal aleatoria de 31 bytes: siempre menor que el módulo del campo BN254. */
export function newSalt() {
  return BigInt("0x" + randomBytes(31).toString("hex"));
}

let poseidonPromise;
export async function poseidon3(a, b, c) {
  poseidonPromise ??= buildPoseidon();
  const p = await poseidonPromise;
  return p.F.toObject(p([BigInt(a), BigInt(b), BigInt(c)]));
}

export const toBe32 = (x) => {
  const hex = BigInt(x).toString(16).padStart(64, "0");
  if (hex.length > 64) throw new Error("valor mayor a 32 bytes");
  return Buffer.from(hex, "hex");
};

/**
 * Convierte una prueba Groth16 de snarkjs al formato que espera groth16-solana:
 * A tal cual (el programa la niega on-chain), B con c1 antes que c0, C tal cual.
 * Devuelve 256 bytes: A(64) || B(128) || C(64), todo big-endian.
 */
export function proofToBytes(proof) {
  const g1 = (p) => Buffer.concat([toBe32(p[0]), toBe32(p[1])]);
  const g2 = (p) => Buffer.concat([toBe32(p[0][1]), toBe32(p[0][0]), toBe32(p[1][1]), toBe32(p[1][0])]);
  return Buffer.concat([g1(proof.pi_a), g2(proof.pi_b), g1(proof.pi_c)]);
}
