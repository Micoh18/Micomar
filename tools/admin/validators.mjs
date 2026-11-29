// Registra los validadores de demostración (operados por el equipo, declarados en el README).
// Crea keys/validator1.json y keys/validator2.json si no existen y llama a `add_validator`.
// Uso: cd tools/admin && node validators.mjs   — No imprime secretos.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const KEYS = join(ROOT, "keys");

function env() {
  const out = {};
  const p = join(ROOT, ".env");
  if (!existsSync(p)) return out;
  for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

function loadOrCreate(name) {
  const p = join(KEYS, `${name}.json`);
  if (existsSync(p)) return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(p, "utf8"))));
  const kp = Keypair.generate();
  writeFileSync(p, JSON.stringify(Array.from(kp.secretKey)), { mode: 0o600 });
  return kp;
}

const e = env();
const conn = new Connection(e.RPC_URL || "https://api.devnet.solana.com", "confirmed");
const programId = new PublicKey(e.PROGRAM_ID || "HkQ5qL5azW3qJxadqtmFq7Ub5TGvffchNUA2HrG6NvsA");
const admin = loadOrCreate("deployer");
const [config] = PublicKey.findProgramAddressSync([Buffer.from("config")], programId);
const disc = createHash("sha256").update("global:add_validator").digest().subarray(0, 8);

for (const name of ["validator1", "validator2"]) {
  const v = loadOrCreate(name);
  const [validator] = PublicKey.findProgramAddressSync([Buffer.from("validator"), v.publicKey.toBuffer()], programId);
  if (await conn.getAccountInfo(validator)) {
    console.log(`${name}: ya registrado  ${v.publicKey.toBase58()}`);
    continue;
  }
  const ix = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: config, isSigner: false, isWritable: false },
      { pubkey: validator, isSigner: false, isWritable: true },
      { pubkey: admin.publicKey, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.concat([disc, v.publicKey.toBuffer()]),
  });
  const sig = await sendAndConfirmTransaction(conn, new Transaction().add(ix), [admin]);
  console.log(`${name}: registrado  ${v.publicKey.toBase58()}\n  firma: ${sig}`);
}
