// Compila el circuito, hace el setup Groth16 y exporta los artefactos versionados a /zk.
//
// Ceremonia: fase 1 = Powers of Tau público de Hermez (2^10). Fase 2 = una sola
// contribución del equipo con entropía aleatoria que se descarta. Es una
// configuración de DESARROLLO (hackathon) y así se declara en el README.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as snarkjs from "snarkjs";

const HERE = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = join(HERE, "..");
const BUILD = join(HERE, "build");
const OUT = join(ROOT, "zk");
const PTAU = join(BUILD, "ppot_0080_10.ptau");
const PTAU_URL = "https://pse-trusted-setup-ppot.s3.eu-central-1.amazonaws.com/pot28_0080/ppot_0080_10.ptau";
// Perpetual Powers of Tau (PSE, 80 contribuciones), recortado a 2^10.
const CIRCOM = process.env.CIRCOM ?? join(ROOT, "tools", "bin", process.platform === "win32" ? "circom.exe" : "circom");

mkdirSync(BUILD, { recursive: true });
mkdirSync(OUT, { recursive: true });

console.log("1/5 compilando circuito…");
execFileSync(CIRCOM, ["in_cell.circom", "--r1cs", "--wasm", "--sym", "-o", "build", "-l", "node_modules"], {
  cwd: HERE,
  stdio: "inherit",
});

if (!existsSync(PTAU)) {
  console.log("2/5 descargando Powers of Tau (2^10)…");
  const res = await fetch(PTAU_URL);
  if (!res.ok) throw new Error(`no se pudo descargar ptau: ${res.status}`);
  writeFileSync(PTAU, Buffer.from(await res.arrayBuffer()));
} else console.log("2/5 Powers of Tau ya descargado");
// El archivo viene del bucket oficial de PSE (enlace del README de perpetualpowersoftau) por HTTPS.
// La verificación completa con snarkjs tarda >10 min en JS; se registra el SHA-256 en zk/SETUP.md.
const ptauSha = createHash("sha256").update(readFileSync(PTAU)).digest("hex");

const r1cs = join(BUILD, "in_cell.r1cs");
const zkey0 = join(BUILD, "in_cell_0000.zkey");
const zkeyFinal = join(BUILD, "in_cell_final.zkey");

console.log("3/5 setup Groth16 (fase 2, una contribución)…");
await snarkjs.zKey.newZKey(r1cs, PTAU, zkey0);
await snarkjs.zKey.contribute(zkey0, zkeyFinal, "micomar-hackathon-dev", randomBytes(64).toString("hex"));

console.log("4/5 exportando clave de verificación…");
const vkey = await snarkjs.zKey.exportVerificationKey(zkeyFinal);
writeFileSync(join(OUT, "verification_key.json"), JSON.stringify(vkey, null, 2));
copyFileSync(zkeyFinal, join(OUT, "in_cell_final.zkey"));
copyFileSync(join(BUILD, "in_cell_js", "in_cell.wasm"), join(OUT, "in_cell.wasm"));

const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const info = await snarkjs.r1cs.info(r1cs);
writeFileSync(
  join(OUT, "SETUP.md"),
  [
    "# Setup del circuito InCell",
    "",
    `- Restricciones: ${info.nConstraints}. Entradas públicas: ${vkey.nPublic} (commitment, cellLatMin, cellLonMin).`,
    `- Fase 1: Perpetual Powers of Tau (PSE, 80 contribuciones), 2^10 (${PTAU_URL}). SHA-256: \`${ptauSha}\`.`,
    "- Fase 2: una sola contribución del equipo con entropía aleatoria descartada.",
    "- **Configuración de desarrollo para la hackathon. No apta para producción**: requiere una ceremonia con varias contribuciones independientes.",
    "",
    "| Archivo | SHA-256 |",
    "|---|---|",
    `| in_cell_final.zkey | \`${sha(join(OUT, "in_cell_final.zkey"))}\` |`,
    `| in_cell.wasm | \`${sha(join(OUT, "in_cell.wasm"))}\` |`,
    `| verification_key.json | \`${sha(join(OUT, "verification_key.json"))}\` |`,
    "",
  ].join("\n"),
);

console.log(`5/5 listo: ${info.nConstraints} restricciones, zkey ${statSync(join(OUT, "in_cell_final.zkey")).size} bytes`);
process.exit(0);
