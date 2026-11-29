// Registro de un hallazgo: foto → zona y huella → prueba → envío.
import { getFindingCount, sendSponsored, type Signer } from "./chain";
import { SPONSOR } from "./config";
import { cellOf } from "./geo";
import { loadPoint, upsertMine, type LocalFinding } from "./mine";
import { photosConfigured, uploadPhoto } from "./photos";
import { ixSubmitFinding } from "./program";
import { commitmentOf, fromHex, proofToBytes, prove, proverInput, toBe32, toHex } from "./zk";

export type Step = "foto" | "zona" | "prueba" | "envio";
export const STEPS: { key: Step; label: string }[] = [
  { key: "foto", label: "Guardando la foto sin datos de ubicación" },
  { key: "zona", label: "Calculando la zona de 11 km" },
  { key: "prueba", label: "Generando la prueba en tu teléfono" },
  { key: "envio", label: "Publicando zona, especie y prueba" },
];

export class OfflineError extends Error {}

const looksOffline = (e: unknown) => {
  const m = String((e as Error)?.message ?? e).toLowerCase();
  return m.includes("sin conexión") || m.includes("network") || m.includes("failed to fetch") || m.includes("load failed");
};

/** Publica un hallazgo guardado en el teléfono. Si no hay red, queda en cola. */
export async function publish(item: LocalFinding, signer: Signer, onStep: (s: Step) => void): Promise<LocalFinding> {
  const point = await loadPoint(item.commitment);
  if (!point) throw new Error("El punto de este hallazgo ya no está en este teléfono");
  try {
    onStep("foto");
    let photoUri = "";
    if (item.photo && item.photoHash && photosConfigured()) {
      photoUri = await uploadPhoto({ base64: item.photo, hashHex: item.photoHash });
    }

    onStep("zona");
    const { cellLatMin, cellLonMin } = cellOf(point.latE6, point.lonE6);
    const commitment = toBe32(commitmentOf(point.latE6, point.lonE6, point.salt));
    if (toHex(commitment) !== item.commitment) throw new Error("La huella guardada no coincide con el punto");

    onStep("prueba");
    const { proof } = await prove(proverInput(point.latE6, point.lonE6, point.salt));
    const proofBytes = proofToBytes(proof);

    onStep("envio");
    let signature = "";
    for (let attempt = 0; ; attempt++) {
      const findingId = await getFindingCount();
      const ix = ixSubmitFinding({
        findingId,
        finder: signer.publicKey,
        payer: SPONSOR,
        speciesId: item.speciesId,
        cellLatMin,
        cellLonMin,
        commitment,
        proof: proofBytes,
        photoHash: item.photoHash ? fromHex(item.photoHash) : new Uint8Array(32),
        photoUri,
      });
      try {
        signature = await sendSponsored([ix], signer, 400_000);
        break;
      } catch (e) {
        // Otro registro tomó el mismo número al mismo tiempo: se reintenta con el siguiente.
        // Cualquier otro error no se reintenta: con una wallet, cada intento pide otra firma.
        const m = String((e as Error)?.message ?? e).toLowerCase();
        const race = m.includes("seeds constraint") || m.includes("already in use");
        if (attempt >= 2 || !race) throw e;
      }
    }
    const done: LocalFinding = { ...item, state: "sent", signature, photo: undefined, error: undefined };
    await upsertMine(signer.publicKey, done);
    return done;
  } catch (e) {
    const offline = looksOffline(e);
    const failed: LocalFinding = { ...item, state: offline ? "queued" : "failed", error: offline ? undefined : String((e as Error).message ?? e) };
    await upsertMine(signer.publicKey, failed);
    if (offline) throw new OfflineError("Sin señal");
    throw e;
  }
}
