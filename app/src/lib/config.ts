import { Platform } from "react-native";
import { PublicKey } from "@solana/web3.js";

export const CLUSTER = "devnet";
export const RPC_URL = process.env.EXPO_PUBLIC_RPC_URL ?? "https://api.devnet.solana.com";
export const PROGRAM_ID = new PublicKey("HkQ5qL5azW3qJxadqtmFq7Ub5TGvffchNUA2HrG6NvsA");

/** Cuenta de la app que paga renta y comisiones. Su clave privada vive solo en el servidor. */
export const SPONSOR = new PublicKey(process.env.EXPO_PUBLIC_SPONSOR ?? "3qDAW93r6Ky5neuUg2T59n5BLHmGy2RFPEEh6FJCAGPC");

/** Origen de la web: sirve /api/* y los archivos de la prueba (/zk/*). En web se usa el mismo origen. */
export const WEB_ORIGIN = process.env.EXPO_PUBLIC_WEB_ORIGIN ?? "https://micomar.xyz";
export const API_BASE = process.env.EXPO_PUBLIC_API_BASE ?? (Platform.OS === "web" ? "" : WEB_ORIGIN);

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? "";
export const PHOTO_BUCKET = "fotos";

export const explorerTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=${CLUSTER}`;
export const explorerAddress = (addr: string) => `https://explorer.solana.com/address/${addr}?cluster=${CLUSTER}`;

/** Validadores de demostración, operados por el equipo (declarados en el README). */
export const DEMO_VALIDATORS = [
  new PublicKey("5usMhRavKCKiZWC2H2e6igvcXv3SwdcoxQCdkGxdvUZ2"),
  new PublicKey("9BAF29ndjLWQ3SKendR7hNAyfThgDfSeoB74ehx9JU9r"),
] as const;
