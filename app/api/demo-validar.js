// POST /api/demo-validar  { finding: base58, validator: 1 | 2, approve: boolean }
// Emite el voto de uno de los dos validadores de demostración, operados por el equipo
// y declarados en el README. Existe para que el jurado pueda recorrer el flujo completo
// sin depender de terceros. No sirve para validar un hallazgo propio del validador.
const { ComputeBudgetProgram, PublicKey, SystemProgram, Transaction, TransactionInstruction } = require("@solana/web3.js");
const { PROGRAM_ID, keypairFromEnv, connection, rateLimit, cors, sendError } = require("./_lib");

const VALIDATE = Buffer.from("306b58ec43142ba4", "hex");
const pda = (seeds) => PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0];

module.exports = async function handler(req, res) {
  if (cors(req, res)) return;
  if (!rateLimit(req, 40, 60 * 60 * 1000)) return res.status(429).json({ error: "Demasiados votos desde esta conexión. Prueba más tarde." });

  const n = Number(req.body?.validator);
  if (n !== 1 && n !== 2) return res.status(400).json({ error: "Validador de demostración desconocido" });
  let finding, sponsor, validator;
  try {
    finding = new PublicKey(String(req.body?.finding));
  } catch {
    return res.status(400).json({ error: "Hallazgo ilegible" });
  }
  try {
    sponsor = keypairFromEnv("SPONSOR_SECRET_KEY");
    validator = keypairFromEnv(`DEMO_VALIDATOR_${n}_SECRET_KEY`);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }

  const ix = new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [
      { pubkey: finding, isSigner: false, isWritable: true },
      { pubkey: pda([Buffer.from("validator"), validator.publicKey.toBuffer()]), isSigner: false, isWritable: false },
      { pubkey: pda([Buffer.from("validation"), finding.toBuffer(), validator.publicKey.toBuffer()]), isSigner: false, isWritable: true },
      { pubkey: validator.publicKey, isSigner: true, isWritable: false },
      { pubkey: sponsor.publicKey, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.concat([VALIDATE, Buffer.from([req.body?.approve ? 1 : 0])]),
  });

  try {
    const conn = connection();
    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash();
    const tx = new Transaction({ feePayer: sponsor.publicKey, blockhash, lastValidBlockHeight });
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 100_000 }), ix);
    tx.sign(sponsor, validator);
    const signature = await conn.sendRawTransaction(tx.serialize(), { preflightCommitment: "confirmed" });
    await conn.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, "confirmed");
    return res.status(200).json({ signature });
  } catch (e) {
    return res.status(400).json({ error: sendError(e) });
  }
};
