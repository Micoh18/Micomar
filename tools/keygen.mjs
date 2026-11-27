// Genera keypairs ed25519 compatibles con Solana sin dependencias (Node >= 18).
// Uso: node tools/keygen.mjs            -> crea keys/deployer.json, keys/program.json y .env si no existen
//      node tools/keygen.mjs --force    -> no sobrescribe nunca un keypair existente; --force solo regenera .env
// Nunca imprime claves secretas: solo direcciones públicas.
import { generateKeyPairSync } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KEYS = join(ROOT, "keys");
const ENV = join(ROOT, ".env");

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function base58(bytes) {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) + BigInt(b);
  let out = "";
  while (n > 0n) {
    out = ALPHABET[Number(n % 58n)] + out;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b !== 0) break;
    out = "1" + out;
  }
  return out;
}

function newKeypair() {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const seed = Buffer.from(privateKey.export({ format: "jwk" }).d, "base64url");
  const pub = Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url");
  return Uint8Array.from([...seed, ...pub]); // formato de solana-keygen: 64 bytes
}

function loadOrCreate(name) {
  const file = join(KEYS, `${name}.json`);
  if (existsSync(file)) {
    return { file, secret: Uint8Array.from(JSON.parse(readFileSync(file, "utf8"))), created: false };
  }
  const secret = newKeypair();
  writeFileSync(file, JSON.stringify(Array.from(secret)), { mode: 0o600 });
  return { file, secret, created: true };
}

mkdirSync(KEYS, { recursive: true });
const deployer = loadOrCreate("deployer");
const program = loadOrCreate("program");
const pub = (k) => base58(k.secret.slice(32));

const force = process.argv.includes("--force");
if (!existsSync(ENV) || force) {
  writeFileSync(
    ENV,
    [
      "# Micomar — variables locales. NO subir al repo (.gitignore lo excluye).",
      "SOLANA_CLUSTER=devnet",
      "RPC_URL=https://api.devnet.solana.com",
      "",
      "# Cuenta del equipo: despliega el programa, es admin y paga las comisiones patrocinadas.",
      `DEPLOYER_PUBKEY=${pub(deployer)}`,
      `DEPLOYER_SECRET_KEY=${base58(deployer.secret)}`,
      "DEPLOYER_KEYPAIR_PATH=keys/deployer.json",
      "",
      "# Dirección del programa (declare_id!). Su keypair está en keys/program.json.",
      `PROGRAM_ID=${pub(program)}`,
      "",
    ].join("\n"),
    { mode: 0o600 },
  );
}

console.log(`deployer ${deployer.created ? "(nuevo)" : "(existente)"}: ${pub(deployer)}`);
console.log(`program  ${program.created ? "(nuevo)" : "(existente)"}: ${pub(program)}`);
console.log(existsSync(ENV) ? ".env listo (sin mostrar secretos)" : "");
