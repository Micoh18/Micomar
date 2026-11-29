// Borrador del registro en curso (entre la cámara y la publicación). Solo en memoria.
export type Draft = {
  photoUri?: string;
  coords?: { lat: number; lon: number; accuracy: number | null };
};
export const draft: Draft = {};
export const resetDraft = () => {
  draft.photoUri = undefined;
  draft.coords = undefined;
};
