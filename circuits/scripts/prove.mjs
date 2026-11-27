// Genera una prueba de ejemplo y la guarda como fixture para los tests del programa.
// La ubicación de ejemplo es sintética (zona de Conguillío), no un hallazgo real.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as snarkjs from "snarkjs";
import { cellOf, encodeLatLon, poseidon3, proofToBytes, toBe32 } from "./lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const ZK = join(ROOT, "zk");

const { latE6, lonE6 } = encodeLatLon(-38.61427, -71.7339);
const { cellLatMin, cellLonMin, cellId } = cellOf(latE6, lonE6);
// Sal fija SOLO para el fixture reproducible; la app usa newSalt().
const salt = 0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdn;
const commitment = await poseidon3(latE6, lonE6, salt);

const input = {
  lat: latE6.toString(), lon: lonE6.toString(), salt: salt.toString(),
  commitment: commitment.toString(), cellLatMin: cellLatMin.toString(), cellLonMin: cellLonMin.toString(),
};

const t0 = Date.now();
const { proof, publicSignals } = await snarkjs.groth16.fullProve(input, join(ZK, "in_cell.wasm"), join(ZK, "in_cell_final.zkey"));
const ms = Date.now() - t0;

const vkey = JSON.parse(readFileSync(join(ZK, "verification_key.json"), "utf8"));
const ok = await snarkjs.groth16.verify(vkey, publicSignals, proof);
if (!ok) throw new Error("la prueba no verifica en snarkjs");

const fixture = {
  note: "Fixture sintético para tests. Ubicación de ejemplo en la zona de Conguillío.",
  latE6, lonE6, salt: salt.toString(), cellLatMin, cellLonMin, cellId,
  commitment: commitment.toString(),
  publicSignals,
  proofBytesHex: proofToBytes(proof).toString("hex"),
  publicInputsHex: publicSignals.map((s) => toBe32(s).toString("hex")),
};
writeFileSync(join(ZK, "fixture.json"), JSON.stringify(fixture, null, 2));
console.log(`prueba OK en ${ms} ms; cellId ${cellId}; fixture en zk/fixture.json`);
process.exit(0);
