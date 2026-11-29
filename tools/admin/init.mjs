// Llama a `initialize` una sola vez: crea la cuenta Config y deja al deployer como admin.
// Uso: cd tools/admin && npm install && node init.mjs
// Lee keys/deployer.json y .env (RPC_URL, PROGRAM_ID). No imprime secretos.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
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

const e = env();
const rpc = e.RPC_URL || "https://api.devnet.solana.com";
const programId = new PublicKey(e.PROGRAM_ID || "HkQ5qL5azW3qJxadqtmFq7Ub5TGvffchNUA2HrG6NvsA");
const admin = Keypair.fromSecretKey(
  Uint8Array.from(JSON.parse(readFileSync(join(ROOT, "keys", "deployer.json"), "utf8"))),
);

const conn = new Connection(rpc, "confirmed");
const [config] = PublicKey.findProgramAddressSync([Buffer.from("config")], programId);

const existing = await conn.getAccountInfo(config);
if (existing) {
  // Config: discriminador (8) + admin (32) + finding_count (8) + bump (1)
  const currentAdmin = new PublicKey(existing.data.subarray(8, 40));
  const count = existing.data.readBigUInt64LE(40);
  console.log("Config ya existe:", config.toBase58());
  console.log("  admin:", currentAdmin.toBase58(), currentAdmin.equals(admin.publicKey) ? "(deployer)" : "(¡NO es el deployer!)");
  console.log("  hallazgos:", count.toString());
  process.exit(currentAdmin.equals(admin.publicKey) ? 0 : 1);
}

const discriminator = createHash("sha256").update("global:initialize").digest().subarray(0, 8);
const ix = new TransactionInstruction({
  programId,
  keys: [
    { pubkey: config, isSigner: false, isWritable: true },
    { pubkey: admin.publicKey, isSigner: true, isWritable: true },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
  ],
  data: discriminator,
});

const sig = await sendAndConfirmTransaction(conn, new Transaction().add(ix), [admin]);
console.log("initialize OK");
console.log("  config:", config.toBase58());
console.log("  admin:", admin.publicKey.toBase58());
console.log("  firma:", sig);
