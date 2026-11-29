// Fotos: se redibujan en el teléfono (eso descarta los metadatos EXIF, incluido el GPS),
// se calcula su SHA-256 y se suben a Supabase Storage. En la cadena queda el hash.
import { Buffer } from "buffer";
import * as Crypto from "expo-crypto";
import { SaveFormat, manipulateAsync } from "expo-image-manipulator";
import { PHOTO_BUCKET, SUPABASE_KEY, SUPABASE_URL } from "./config";
import { toHex } from "./zk";

export type PreparedPhoto = { base64: string; hashHex: string };

export const photosConfigured = () => !!SUPABASE_URL && !!SUPABASE_KEY;

export async function preparePhoto(uri: string): Promise<PreparedPhoto> {
  const out = await manipulateAsync(uri, [{ resize: { width: 1024 } }], { compress: 0.6, format: SaveFormat.JPEG, base64: true });
  if (!out.base64) throw new Error("No se pudo procesar la foto");
  const bytes = Buffer.from(out.base64, "base64");
  const hash = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, bytes);
  return { base64: out.base64, hashHex: toHex(new Uint8Array(hash)) };
}

export const dataUri = (base64: string) => `data:image/jpeg;base64,${base64}`;

/** Sube la foto y devuelve el identificador que se guarda en la cadena (`sb:<hash>.jpg`). */
export async function uploadPhoto(p: PreparedPhoto): Promise<string> {
  if (!photosConfigured()) throw new Error("El almacenamiento de fotos no está configurado");
  const name = `${p.hashHex}.jpg`;
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${PHOTO_BUCKET}/${name}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${SUPABASE_KEY}`, "content-type": "image/jpeg" },
    body: Buffer.from(p.base64, "base64"),
  });
  // 409: la misma foto ya estaba subida (el nombre es su hash).
  if (!res.ok && res.status !== 409) {
    const body = await res.json().catch(() => ({}));
    if (body?.statusCode !== "409" && body?.error !== "Duplicate") throw new Error("No se pudo subir la foto");
  }
  return `sb:${name}`;
}

export function photoUrl(photoUri: string): string | null {
  if (!photoUri.startsWith("sb:") || !SUPABASE_URL) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${photoUri.slice(3)}`;
}
