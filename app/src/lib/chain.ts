// Lecturas del programa y envío de transacciones con comisión pagada por la app.
import { Buffer } from "buffer";
import { ComputeBudgetProgram, Connection, PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import { base58 } from "./b58";
import { API_BASE, PROGRAM_ID, RPC_URL, SPONSOR } from "./config";
import {
  ACC,
  OFF,
  configPda,
  decodeAccessRequest,
  decodeBadge,
  decodeConfig,
  decodeFinding,
  decodeValidation,
  decodeValidator,
  findingPda,
  validatorPda,
  type AccessRequest,
  type Badge,
  type Finding,
  type Validation,
} from "./program";

export const conn = new Connection(RPC_URL, "confirmed");

type Filter = { offset: number; bytes: string };
async function list<T>(disc: number[], decode: (k: PublicKey, d: Buffer) => T, filters: Filter[] = []): Promise<T[]> {
  const accounts = await conn.getProgramAccounts(PROGRAM_ID, {
    filters: [{ memcmp: { offset: 0, bytes: base58(disc) } }, ...filters.map((memcmp) => ({ memcmp }))],
  });
  return accounts.map((a) => decode(a.pubkey, a.account.data as Buffer));
}

export async function getFindingCount(): Promise<bigint> {
  const info = await conn.getAccountInfo(configPda());
  if (!info) throw new Error("El programa no está inicializado en esta red");
  return decodeConfig(info.data as Buffer).findingCount;
}

export const listFindings = () => list<Finding>(ACC.finding, decodeFinding).then((l) => l.sort((a, b) => b.createdAt - a.createdAt));

export const listFindingsBy = (finder: PublicKey) =>
  list<Finding>(ACC.finding, decodeFinding, [{ offset: OFF.findingFinder, bytes: finder.toBase58() }]).then((l) =>
    l.sort((a, b) => b.createdAt - a.createdAt),
  );

export async function getFinding(id: bigint): Promise<Finding | null> {
  const address = findingPda(id);
  const info = await conn.getAccountInfo(address);
  return info ? decodeFinding(address, info.data as Buffer) : null;
}

export async function getFindingAt(address: PublicKey): Promise<Finding | null> {
  const info = await conn.getAccountInfo(address);
  return info ? decodeFinding(address, info.data as Buffer) : null;
}

export const listValidations = (finding?: PublicKey) =>
  list<Validation>(ACC.validation, decodeValidation, finding ? [{ offset: OFF.validationFinding, bytes: finding.toBase58() }] : []);

export const listBadges = (owner: PublicKey) =>
  list<Badge>(ACC.badge, decodeBadge, [{ offset: OFF.badgeOwner, bytes: owner.toBase58() }]);

export const listAccessForFinding = (finding: PublicKey) =>
  list<AccessRequest>(ACC.accessRequest, decodeAccessRequest, [{ offset: OFF.accessFinding, bytes: finding.toBase58() }]);

export const listAccessBy = (researcher: PublicKey) =>
  list<AccessRequest>(ACC.accessRequest, decodeAccessRequest, [{ offset: OFF.accessResearcher, bytes: researcher.toBase58() }]);

export const listAccessAll = () => list<AccessRequest>(ACC.accessRequest, decodeAccessRequest);

export async function getAccessAt(address: PublicKey): Promise<AccessRequest | null> {
  const info = await conn.getAccountInfo(address);
  return info ? decodeAccessRequest(address, info.data as Buffer) : null;
}

export async function isActiveValidator(authority: PublicKey): Promise<boolean> {
  const info = await conn.getAccountInfo(validatorPda(authority));
  return !!info && decodeValidator(info.data as Buffer).active;
}

export type Signer = { publicKey: PublicKey; sign(tx: Transaction): Promise<Transaction> };

export class ApiError extends Error {}

async function api<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_BASE + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new ApiError("Sin conexión con el servicio de Micomar");
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.error ?? `El servicio respondió ${res.status}`);
  return json as T;
}

/**
 * Arma la transacción con la app como pagadora, la firma quien corresponda en el
 * teléfono y la envía a /api/sponsor, que solo acepta instrucciones de Micomar.
 */
export async function sendSponsored(ixs: TransactionInstruction[], signer: Signer | null, units = 300_000): Promise<string> {
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash();
  let tx = new Transaction({ feePayer: SPONSOR, blockhash, lastValidBlockHeight });
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units }), ...ixs);
  if (signer) tx = await signer.sign(tx);
  const raw = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
  const { signature } = await api<{ signature: string }>("/api/sponsor", { tx: Buffer.from(raw).toString("base64") });
  const res = await conn.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, "confirmed");
  if (res.value.err) throw new Error("La red rechazó la transacción");
  return signature;
}

/** Voto de un validador de demostración (operado por el equipo, ver README). */
export const demoValidate = (finding: PublicKey, validator: 1 | 2, approve: boolean) =>
  api<{ signature: string }>("/api/demo-validar", { finding: finding.toBase58(), validator, approve });
