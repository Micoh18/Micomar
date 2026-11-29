// Android: Mobile Wallet Adapter (Solana Mobile). La wallet instalada firma; la comisión
// la sigue pagando la app, así que la wallet solo agrega la firma de la persona.
import { Buffer } from "buffer";
import {
  SolanaMobileWalletAdapterErrorCode,
  SolanaMobileWalletAdapterProtocolErrorCode,
  type AuthorizationResult,
} from "@solana-mobile/mobile-wallet-adapter-protocol";
import { transact, type Web3MobileWallet } from "@solana-mobile/mobile-wallet-adapter-protocol-web3js";
import { PublicKey, type Transaction } from "@solana/web3.js";
import { Platform } from "react-native";
import { CLUSTER, WEB_ORIGIN } from "./config";
import { kv } from "./store";

// La wallet exige que `uri` sea absoluta y que `icon` sea relativa a ella.
const IDENTITY = { name: "Micomar", uri: WEB_ORIGIN, icon: "favicon.ico" };
const CHAIN = `solana:${CLUSTER}` as const;
const TOKEN = "account.walletToken";

export const walletAvailable = Platform.OS === "android";

// Dentro de la sesión, los rechazos de la wallet llegan como el error nativo sin convertir
// (code "JSON_RPC_ERROR"); al salir de transact() ya vienen como error de protocolo con
// el código numérico. Se cubren las dos formas.
function rpcCode(e: unknown): number | undefined {
  const err = e as { code?: unknown; userInfo?: { jsonRpcErrorCode?: number } } | null;
  if (err?.code === "JSON_RPC_ERROR") return err.userInfo?.jsonRpcErrorCode;
  return typeof err?.code === "number" ? err.code : undefined;
}

function translate(e: unknown): Error {
  const code = (e as { code?: unknown } | null)?.code;
  if (code === SolanaMobileWalletAdapterErrorCode.ERROR_WALLET_NOT_FOUND)
    return new Error("No hay ninguna wallet de Solana instalada en este teléfono");
  switch (rpcCode(e)) {
    case SolanaMobileWalletAdapterProtocolErrorCode.ERROR_AUTHORIZATION_FAILED:
      return new Error("La wallet no autorizó a Micomar");
    case SolanaMobileWalletAdapterProtocolErrorCode.ERROR_NOT_SIGNED:
      return new Error("La wallet no firmó la transacción");
  }
  return e instanceof Error ? e : new Error("No se pudo usar la wallet");
}

async function session<T>(fn: (wallet: Web3MobileWallet) => Promise<T>): Promise<T> {
  try {
    return await transact(fn);
  } catch (e) {
    throw translate(e);
  }
}

const addressOf = (account: AuthorizationResult["accounts"][number]) =>
  new PublicKey(Buffer.from(account.address, "base64"));

export async function connectWallet(): Promise<PublicKey> {
  return session(async (wallet) => {
    const auth = await wallet.authorize({ identity: IDENTITY, chain: CHAIN });
    await kv.set(TOKEN, auth.auth_token);
    return addressOf(auth.accounts[0]);
  });
}

export async function signWithWallet(tx: Transaction): Promise<Transaction> {
  const saved = await kv.get<string | null>(TOKEN, null);
  return session(async (wallet) => {
    let auth: AuthorizationResult | null = null;
    if (saved) {
      try {
        auth = await wallet.authorize({ identity: IDENTITY, chain: CHAIN, auth_token: saved });
      } catch (e) {
        // Token vencido o revocado desde la wallet: se pide la autorización de nuevo.
        if (rpcCode(e) !== SolanaMobileWalletAdapterProtocolErrorCode.ERROR_AUTHORIZATION_FAILED) throw e;
      }
    }
    auth ??= await wallet.authorize({ identity: IDENTITY, chain: CHAIN });
    await kv.set(TOKEN, auth.auth_token);

    // Si la persona eligió otra cuenta en la wallet, su firma no serviría para esta transacción.
    const message = tx.compileMessage();
    const signers = message.accountKeys.slice(0, message.header.numRequiredSignatures);
    if (!auth.accounts.some((a) => signers.some((s) => s.equals(addressOf(a)))))
      throw new Error("La wallet abrió otra cuenta. Elige la cuenta con la que entraste a Micomar.");

    const [signed] = await wallet.signTransactions({ transactions: [tx] });
    return signed;
  });
}
