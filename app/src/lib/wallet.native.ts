// Android: Mobile Wallet Adapter (Solana Mobile). La wallet instalada firma; la comisión
// la sigue pagando la app, así que la wallet solo agrega la firma de la persona.
import { Buffer } from "buffer";
import { transact } from "@solana-mobile/mobile-wallet-adapter-protocol-web3js";
import { PublicKey, type Transaction } from "@solana/web3.js";
import { Platform } from "react-native";
import { CLUSTER, WEB_ORIGIN } from "./config";
import { kv } from "./store";

const IDENTITY = { name: "Micomar", uri: WEB_ORIGIN, icon: "favicon.ico" };
const CHAIN = `solana:${CLUSTER}` as const;
const TOKEN = "account.walletToken";

export const walletAvailable = Platform.OS === "android";

export async function connectWallet(): Promise<PublicKey> {
  return transact(async (wallet) => {
    const auth = await wallet.authorize({ identity: IDENTITY, chain: CHAIN });
    await kv.set(TOKEN, auth.auth_token);
    return new PublicKey(Buffer.from(auth.accounts[0].address, "base64"));
  });
}

export async function signWithWallet(tx: Transaction): Promise<Transaction> {
  const saved = await kv.get<string | null>(TOKEN, null);
  return transact(async (wallet) => {
    const auth = await wallet.authorize({ identity: IDENTITY, chain: CHAIN, auth_token: saved ?? undefined });
    await kv.set(TOKEN, auth.auth_token);
    const [signed] = await wallet.signTransactions({ transactions: [tx] });
    return signed;
  });
}
