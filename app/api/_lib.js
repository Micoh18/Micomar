// Utilidades compartidas por las funciones del servidor (Vercel, Node, CommonJS).
// Las claves llegan por variables de entorno; nunca se escriben en respuestas ni en registros.
const { Connection, Keypair, PublicKey } = require("@solana/web3.js");

const PROGRAM_ID = new PublicKey(process.env.PROGRAM_ID || "HkQ5qL5azW3qJxadqtmFq7Ub5TGvffchNUA2HrG6NvsA");
const RPC_URL = process.env.RPC_URL || "https://api.devnet.solana.com";

function keypairFromEnv(name) {
  const raw = process.env[name];
  if (!raw) throw new Error(`Falta configurar ${name} en el servidor`);
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw)));
}

const connection = () => new Connection(RPC_URL, "confirmed");

// Límite por dirección IP. Vive en memoria de cada instancia: frena abusos simples, no ataques.
const hits = new Map();
function rateLimit(req, max, windowMs) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (list.length >= max) return false;
  list.push(now);
  hits.set(ip, list);
  return true;
}

function cors(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return true;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "Solo POST" });
    return true;
  }
  return false;
}

/** Mensaje legible de un error de envío, con el motivo del programa si lo hay. */
function sendError(e) {
  const logs = e?.logs || e?.transactionLogs || [];
  const line = logs.find((l) => l.includes("Error Message:"));
  if (line) return line.split("Error Message:")[1].trim();
  return "La red rechazó la transacción";
}

module.exports = { PROGRAM_ID, RPC_URL, keypairFromEnv, connection, rateLimit, cors, sendError };
