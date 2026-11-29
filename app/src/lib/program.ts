// Cliente del programa Micomar escrito a mano (sin IDL): direcciones, instrucciones y lectura de cuentas.
import { Buffer } from "buffer";
import { PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import { PROGRAM_ID } from "./config";

// sha256("global:<nombre>")[0..8] y sha256("account:<Nombre>")[0..8]
export const IX = {
  submitFinding: [58, 71, 146, 40, 86, 184, 103, 102],
  validateFinding: [48, 107, 88, 236, 67, 20, 43, 164],
  claimBadge: [111, 30, 18, 17, 228, 252, 239, 102],
  requestAccess: [102, 165, 38, 148, 139, 189, 106, 47],
  resolveAccess: [98, 39, 67, 4, 210, 169, 71, 129],
};
export const ACC = {
  config: [155, 12, 170, 224, 30, 250, 204, 130],
  validator: [108, 40, 172, 51, 190, 198, 22, 15],
  finding: [207, 23, 56, 14, 197, 170, 203, 34],
  validation: [130, 241, 151, 113, 169, 195, 219, 148],
  badge: [40, 127, 162, 181, 177, 154, 1, 48],
  accessRequest: [165, 109, 87, 16, 193, 252, 188, 174],
};

export const MAX_URI_LEN = 96;
export const QUORUM = 2;

const u32 = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
const u64 = (n: bigint) => {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(n);
  return b;
};
const str = (s: string) => {
  const b = Buffer.from(s, "utf8");
  return Buffer.concat([u32(b.length), b]);
};
const pda = (seeds: (Buffer | Uint8Array)[]) => PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0];

export const configPda = () => pda([Buffer.from("config")]);
export const validatorPda = (authority: PublicKey) => pda([Buffer.from("validator"), authority.toBuffer()]);
export const findingPda = (id: bigint) => pda([Buffer.from("finding"), u64(id)]);
export const validationPda = (finding: PublicKey, authority: PublicKey) =>
  pda([Buffer.from("validation"), finding.toBuffer(), authority.toBuffer()]);
export const badgePda = (owner: PublicKey, speciesId: number) => pda([Buffer.from("badge"), owner.toBuffer(), u32(speciesId)]);
export const accessPda = (finding: PublicKey, researcher: PublicKey) =>
  pda([Buffer.from("access"), finding.toBuffer(), researcher.toBuffer()]);

const meta = (pubkey: PublicKey, isWritable = false, isSigner = false) => ({ pubkey, isWritable, isSigner });
const SYS = meta(SystemProgram.programId);

export function ixSubmitFinding(a: {
  findingId: bigint;
  finder: PublicKey;
  payer: PublicKey;
  speciesId: number;
  cellLatMin: number;
  cellLonMin: number;
  commitment: Uint8Array;
  proof: Uint8Array;
  photoHash: Uint8Array;
  photoUri: string;
}) {
  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [meta(configPda(), true), meta(findingPda(a.findingId), true), meta(a.finder, false, true), meta(a.payer, true, true), SYS],
    data: Buffer.concat([
      Buffer.from(IX.submitFinding),
      u32(a.speciesId),
      u32(a.cellLatMin),
      u32(a.cellLonMin),
      Buffer.from(a.commitment),
      Buffer.from(a.proof),
      Buffer.from(a.photoHash),
      str(a.photoUri),
    ]),
  });
}

export function ixValidateFinding(a: { finding: PublicKey; authority: PublicKey; payer: PublicKey; approve: boolean }) {
  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [
      meta(a.finding, true),
      meta(validatorPda(a.authority)),
      meta(validationPda(a.finding, a.authority), true),
      meta(a.authority, false, true),
      meta(a.payer, true, true),
      SYS,
    ],
    data: Buffer.concat([Buffer.from(IX.validateFinding), Buffer.from([a.approve ? 1 : 0])]),
  });
}

export function ixClaimBadge(a: { finding: PublicKey; finder: PublicKey; speciesId: number; payer: PublicKey }) {
  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [meta(a.finding), meta(badgePda(a.finder, a.speciesId), true), meta(a.payer, true, true), SYS],
    data: Buffer.from(IX.claimBadge),
  });
}

export function ixRequestAccess(a: { finding: PublicKey; researcher: PublicKey; payer: PublicKey; encPubkey: Uint8Array; reason: string }) {
  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [meta(a.finding), meta(accessPda(a.finding, a.researcher), true), meta(a.researcher, false, true), meta(a.payer, true, true), SYS],
    data: Buffer.concat([Buffer.from(IX.requestAccess), Buffer.from(a.encPubkey), str(a.reason)]),
  });
}

export function ixResolveAccess(a: {
  finding: PublicKey;
  researcher: PublicKey;
  finder: PublicKey;
  approve: boolean;
  ephPubkey: Uint8Array;
  nonce: Uint8Array;
  ciphertext: Uint8Array;
}) {
  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [meta(a.finding), meta(accessPda(a.finding, a.researcher), true), meta(a.finder, false, true)],
    data: Buffer.concat([
      Buffer.from(IX.resolveAccess),
      Buffer.from([a.approve ? 1 : 0]),
      Buffer.from(a.ephPubkey),
      Buffer.from(a.nonce),
      u32(a.ciphertext.length),
      Buffer.from(a.ciphertext),
    ]),
  });
}

// ───────────────────────────────────────────── lectura de cuentas

class Reader {
  private o = 8; // salta el discriminador
  constructor(private b: Buffer) {}
  u8() {
    return this.b.readUInt8(this.o++);
  }
  u32() {
    const v = this.b.readUInt32LE(this.o);
    this.o += 4;
    return v;
  }
  u64() {
    const v = this.b.readBigUInt64LE(this.o);
    this.o += 8;
    return v;
  }
  i64() {
    const v = Number(this.b.readBigInt64LE(this.o));
    this.o += 8;
    return v;
  }
  bytes(n: number) {
    const v = Uint8Array.from(this.b.subarray(this.o, this.o + n));
    this.o += n;
    return v;
  }
  key() {
    return new PublicKey(this.bytes(32));
  }
  str() {
    return Buffer.from(this.bytes(this.u32())).toString("utf8");
  }
  vec() {
    return this.bytes(this.u32());
  }
}

export type FindingStatus = "pending" | "verified" | "rejected";
const FINDING_STATUS: FindingStatus[] = ["pending", "verified", "rejected"];

export type Finding = {
  address: PublicKey;
  id: bigint;
  finder: PublicKey;
  speciesId: number;
  cellId: number;
  cellLatMin: number;
  cellLonMin: number;
  commitment: Uint8Array;
  photoHash: Uint8Array;
  photoUri: string;
  createdAt: number;
  status: FindingStatus;
  approvals: number;
  rejections: number;
};

export function decodeFinding(address: PublicKey, data: Buffer): Finding {
  const r = new Reader(data);
  return {
    address,
    id: r.u64(),
    finder: r.key(),
    speciesId: r.u32(),
    cellId: r.u32(),
    cellLatMin: r.u32(),
    cellLonMin: r.u32(),
    commitment: r.bytes(32),
    photoHash: r.bytes(32),
    photoUri: r.str(),
    createdAt: r.i64(),
    status: FINDING_STATUS[r.u8()],
    approvals: r.u8(),
    rejections: r.u8(),
  };
}

export type Validation = { address: PublicKey; finding: PublicKey; validator: PublicKey; approve: boolean; at: number };
export function decodeValidation(address: PublicKey, data: Buffer): Validation {
  const r = new Reader(data);
  return { address, finding: r.key(), validator: r.key(), approve: r.u8() === 1, at: r.i64() };
}

export type Badge = { address: PublicKey; owner: PublicKey; speciesId: number; finding: PublicKey; earnedAt: number };
export function decodeBadge(address: PublicKey, data: Buffer): Badge {
  const r = new Reader(data);
  return { address, owner: r.key(), speciesId: r.u32(), finding: r.key(), earnedAt: r.i64() };
}

export type AccessStatus = "pending" | "approved" | "denied";
const ACCESS_STATUS: AccessStatus[] = ["pending", "approved", "denied"];
export type AccessRequest = {
  address: PublicKey;
  finding: PublicKey;
  researcher: PublicKey;
  encPubkey: Uint8Array;
  reason: string;
  status: AccessStatus;
  ephPubkey: Uint8Array;
  nonce: Uint8Array;
  ciphertext: Uint8Array;
  requestedAt: number;
  resolvedAt: number;
};
export function decodeAccessRequest(address: PublicKey, data: Buffer): AccessRequest {
  const r = new Reader(data);
  return {
    address,
    finding: r.key(),
    researcher: r.key(),
    encPubkey: r.bytes(32),
    reason: r.str(),
    status: ACCESS_STATUS[r.u8()],
    ephPubkey: r.bytes(32),
    nonce: r.bytes(24),
    ciphertext: r.vec(),
    requestedAt: r.i64(),
    resolvedAt: r.i64(),
  };
}

export function decodeConfig(data: Buffer) {
  const r = new Reader(data);
  return { admin: r.key(), findingCount: r.u64() };
}

export function decodeValidator(data: Buffer) {
  const r = new Reader(data);
  return { authority: r.key(), active: r.u8() === 1 };
}

// Desplazamientos para filtros memcmp
export const OFF = {
  findingFinder: 16,
  validationFinding: 8,
  badgeOwner: 8,
  accessFinding: 8,
  accessResearcher: 40,
};
