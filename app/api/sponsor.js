// POST /api/sponsor  { tx: base64 }
// Paga renta y comisión de transacciones de Micomar. Firma solo si TODAS las
// instrucciones son del programa (más el límite de cómputo) y si la cuenta
// pagadora aparece únicamente en el lugar de `payer`.
const { ComputeBudgetProgram, Transaction } = require("@solana/web3.js");
const { PROGRAM_ID, keypairFromEnv, connection, rateLimit, cors, sendError } = require("./_lib");

// discriminador (hex) → posición de `payer` entre las cuentas (-1: no lleva) y cantidad de cuentas
const ALLOWED = {
  "3a47922856b86766": { payer: 3, accounts: 5 }, // submit_finding
  "306b58ec43142ba4": { payer: 4, accounts: 6 }, // validate_finding
  "6f1e1211e4fcef66": { payer: 2, accounts: 4 }, // claim_badge
  "66a526948bbd6a2f": { payer: 3, accounts: 5 }, // request_access
  "62274304d2a94781": { payer: -1, accounts: 3 }, // resolve_access
};
const MAX_UNITS = 400_000;
// Algunas wallets (Phantom) agregan una comisión de prioridad al firmar. Se acepta con tope:
// la paga la app, así que el total no puede pasar de 0,0002 SOL por transacción.
const MAX_PRIORITY_LAMPORTS = 200_000n;

function check(tx, sponsor) {
  if (!tx.feePayer || !tx.feePayer.equals(sponsor)) return "La transacción no usa la cuenta pagadora de Micomar";
  if (tx.instructions.length < 1 || tx.instructions.length > 4) return "Cantidad de instrucciones no permitida";
  let own = 0;
  let units = 200_000n; // valor por omisión de la red para una instrucción
  let price = 0n; // microlamports por unidad de cómputo
  for (const ix of tx.instructions) {
    if (ix.programId.equals(ComputeBudgetProgram.programId)) {
      if (ix.data[0] === 2 && ix.data.length === 5) {
        units = BigInt(ix.data.readUInt32LE(1)); // SetComputeUnitLimit
        if (units > BigInt(MAX_UNITS)) return "Presupuesto de cómputo no permitido";
      } else if (ix.data[0] === 3 && ix.data.length === 9) {
        price = ix.data.readBigUInt64LE(1); // SetComputeUnitPrice
      } else return "Presupuesto de cómputo no permitido";
      continue;
    }
    if (!ix.programId.equals(PROGRAM_ID)) return "Solo se pagan instrucciones del programa Micomar";
    const rule = ALLOWED[ix.data.subarray(0, 8).toString("hex")];
    if (!rule || ix.keys.length !== rule.accounts) return "Instrucción no permitida";
    for (let i = 0; i < ix.keys.length; i++) {
      if (ix.keys[i].pubkey.equals(sponsor) && i !== rule.payer) return "La cuenta pagadora no puede ocupar ese lugar";
    }
    own++;
  }
  if (own !== 1) return "Debe haber exactamente una instrucción de Micomar";
  if ((price * units) / 1_000_000n > MAX_PRIORITY_LAMPORTS) return "Comisión de prioridad demasiado alta";
  return null;
}

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;
  if (!rateLimit(req, 30, 60 * 60 * 1000)) return res.status(429).json({ error: "Demasiados envíos desde esta conexión. Prueba más tarde." });

  let sponsor;
  try {
    sponsor = keypairFromEnv("SPONSOR_SECRET_KEY");
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }

  let tx;
  try {
    tx = Transaction.from(Buffer.from(String(req.body?.tx || ""), "base64"));
  } catch {
    return res.status(400).json({ error: "Transacción ilegible" });
  }
  const problem = check(tx, sponsor.publicKey);
  if (problem) return res.status(400).json({ error: problem });

  try {
    tx.partialSign(sponsor);
    if (!tx.verifySignatures()) return res.status(400).json({ error: "Falta una firma o no es válida" });
    const signature = await connection().sendRawTransaction(tx.serialize(), { preflightCommitment: "confirmed" });
    return res.status(200).json({ signature });
  } catch (e) {
    return res.status(400).json({ error: sendError(e) });
  }
};

module.exports.check = check;
