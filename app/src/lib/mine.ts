// Lo que solo existe en este teléfono: el punto exacto y la sal de cada hallazgo propio,
// la cola de registros sin enviar y las claves para recibir puntos compartidos.
import type { PublicKey } from "@solana/web3.js";
import type { Point } from "./sealed";
import { kv, secure } from "./store";
import { fromHex, toHex } from "./zk";

export type LocalFinding = {
  commitment: string; // hex de 32 bytes: identifica el hallazgo en la cadena
  speciesId: number;
  cellLatMin: number;
  cellLonMin: number;
  createdAt: number; // ms
  state: "queued" | "sent" | "failed";
  photo?: string; // JPEG en base64 ya sin EXIF; se descarta al publicarse
  photoHash?: string;
  signature?: string;
  error?: string;
};

const indexKey = (owner: PublicKey) => `mine.${owner.toBase58()}`;

export const loadMine = (owner: PublicKey) => kv.get<LocalFinding[]>(indexKey(owner), []);

export async function upsertMine(owner: PublicKey, item: LocalFinding) {
  const all = await loadMine(owner);
  const i = all.findIndex((x) => x.commitment === item.commitment);
  if (i >= 0) all[i] = item;
  else all.unshift(item);
  await kv.set(indexKey(owner), all);
}

export async function removeMine(owner: PublicKey, commitment: string) {
  const all = await loadMine(owner);
  await kv.set(
    indexKey(owner),
    all.filter((x) => x.commitment !== commitment),
  );
  await secure.del(`pt.${commitment}`);
}

export async function savePoint(commitment: string, p: Point) {
  await secure.set(`pt.${commitment}`, JSON.stringify({ latE6: p.latE6, lonE6: p.lonE6, salt: p.salt.toString() }));
}

export async function loadPoint(commitment: string): Promise<Point | null> {
  const raw = await secure.get(`pt.${commitment}`);
  if (!raw) return null;
  const j = JSON.parse(raw);
  return { latE6: j.latE6, lonE6: j.lonE6, salt: BigInt(j.salt) };
}

// Clave x25519 con la que este teléfono recibe el punto de un hallazgo ajeno.
export const saveEncKey = (accessAddress: string, secretKey: Uint8Array) => secure.set(`enc.${accessAddress}`, toHex(secretKey));
export async function loadEncKey(accessAddress: string): Promise<Uint8Array | null> {
  const raw = await secure.get(`enc.${accessAddress}`);
  return raw ? fromHex(raw) : null;
}
