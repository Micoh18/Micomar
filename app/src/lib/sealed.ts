// Entrega del punto exacto: nacl.box (x25519 + XSalsa20-Poly1305) con clave efímera.
// Contenido: latE6 (u32 LE) | lonE6 (u32 LE) | salt (31 bytes BE) = 39 bytes → 55 cifrados.
import "@/polyfills";
import nacl from "tweetnacl";
import { commitmentOf, fromHex, toBe32, toHex } from "./zk";

export type Point = { latE6: number; lonE6: number; salt: bigint };

export const newEncKeypair = () => nacl.box.keyPair();

function pack(p: Point): Uint8Array {
  const out = new Uint8Array(39);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, p.latE6, true);
  dv.setUint32(4, p.lonE6, true);
  out.set(toBe32(p.salt).subarray(1), 8);
  return out;
}

function unpack(b: Uint8Array): Point {
  if (b.length !== 39) throw new Error("Entrega con formato desconocido");
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return { latE6: dv.getUint32(0, true), lonE6: dv.getUint32(4, true), salt: BigInt("0x" + toHex(b.subarray(8))) };
}

export function sealPoint(p: Point, recipientEncPubkey: Uint8Array) {
  const eph = nacl.box.keyPair();
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const ciphertext = nacl.box(pack(p), nonce, recipientEncPubkey, eph.secretKey);
  return { ephPubkey: eph.publicKey, nonce, ciphertext };
}

/** Descifra y comprueba que el punto coincide con la huella publicada. */
export function openPoint(
  d: { ephPubkey: Uint8Array; nonce: Uint8Array; ciphertext: Uint8Array },
  encSecretKey: Uint8Array,
  commitment: Uint8Array,
): { point: Point; matches: boolean } {
  const plain = nacl.box.open(d.ciphertext, d.nonce, d.ephPubkey, encSecretKey);
  if (!plain) throw new Error("No se pudo descifrar: esta entrega no era para esta clave");
  const point = unpack(plain);
  const matches = toHex(toBe32(commitmentOf(point.latE6, point.lonE6, point.salt))) === toHex(commitment);
  return { point, matches };
}

export { fromHex, toHex };
