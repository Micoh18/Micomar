// Catálogo corto del MVP (fuera de la cadena). El id es el que se guarda en el programa.
export type Species = { id: number; key: string; name: string; latin: string };

export const SPECIES: Species[] = [
  { id: 1, key: "diguene", name: "Digüeñe", latin: "Cyttaria espinosae" },
  { id: 2, key: "pinatra", name: "Pinatra", latin: "Cyttaria hariotii" },
  { id: 3, key: "morchella", name: "Morchella", latin: "Morchella sp." },
  { id: 4, key: "changle", name: "Changle", latin: "Ramaria flava" },
  { id: 5, key: "lengua-de-vaca", name: "Lengua de vaca", latin: "Fistulina antarctica" },
  { id: 6, key: "loyo", name: "Loyo", latin: "Boletus loyo" },
  { id: 7, key: "gargal", name: "Gargal", latin: "Grifola gargal" },
  { id: 8, key: "hongo-de-pino", name: "Hongo de pino", latin: "Suillus luteus" },
  { id: 9, key: "amanita-roja", name: "Amanita roja", latin: "Amanita muscaria" },
  { id: 10, key: "lactario", name: "Lactario", latin: "Lactarius deliciosus" },
  { id: 11, key: "hongo-ostra", name: "Hongo ostra", latin: "Pleurotus ostreatus" },
  { id: 12, key: "cortinario", name: "Cortinario", latin: "Cortinarius magellanicus" },
];

const UNKNOWN: Species = { id: 0, key: "", name: "Especie fuera del catálogo", latin: "" };
export const speciesById = (id: number) => SPECIES.find((s) => s.id === id) ?? { ...UNKNOWN, id };
