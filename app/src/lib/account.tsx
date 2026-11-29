// Cuenta del usuario. Por defecto es una cuenta creada en el teléfono; en Android
// se puede conectar una wallet instalada (Mobile Wallet Adapter, ver wallet.native.ts).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Keypair, PublicKey, Transaction } from "@solana/web3.js";
import { base58, base58Decode } from "./b58";
import type { Signer } from "./chain";
import { kv, secure } from "./store";
import { fromHex, toHex } from "./zk";
import { connectWallet, signWithWallet, walletAvailable } from "./wallet";

export type Account = Signer & { kind: "local" | "wallet" };

type Ctx = {
  ready: boolean;
  account: Account | null;
  walletAvailable: boolean;
  createLocal(): Promise<void>;
  importLocal(secret: string): Promise<void>;
  connect(): Promise<void>;
  backupKey(): Promise<string | null>;
  forget(): Promise<void>;
};

const AccountContext = createContext<Ctx | null>(null);
const SK = "account.sk";
const WALLET = "account.wallet";

const localAccount = (kp: Keypair): Account => ({
  kind: "local",
  publicKey: kp.publicKey,
  async sign(tx: Transaction) {
    tx.partialSign(kp);
    return tx;
  },
});

const walletAccount = (publicKey: PublicKey): Account => ({
  kind: "wallet",
  publicKey,
  sign: (tx: Transaction) => signWithWallet(tx),
});

export function AccountProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const sk = await secure.get(SK);
        if (sk) setAccount(localAccount(Keypair.fromSecretKey(fromHex(sk))));
        else {
          const w = await kv.get<string | null>(WALLET, null);
          if (w) setAccount(walletAccount(new PublicKey(w)));
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const createLocal = useCallback(async () => {
    const kp = Keypair.generate();
    await secure.set(SK, toHex(kp.secretKey));
    setAccount(localAccount(kp));
  }, []);

  const importLocal = useCallback(async (secret: string) => {
    const text = secret.trim();
    let bytes: Uint8Array;
    try {
      bytes = text.startsWith("[") ? Uint8Array.from(JSON.parse(text)) : base58Decode(text);
    } catch {
      throw new Error("No se pudo leer la clave de respaldo");
    }
    if (bytes.length !== 64) throw new Error("La clave de respaldo no tiene el largo esperado");
    const kp = Keypair.fromSecretKey(bytes);
    await secure.set(SK, toHex(kp.secretKey));
    setAccount(localAccount(kp));
  }, []);

  const connect = useCallback(async () => {
    const pk = await connectWallet();
    await kv.set(WALLET, pk.toBase58());
    setAccount(walletAccount(pk));
  }, []);

  const backupKey = useCallback(async () => {
    const sk = await secure.get(SK);
    return sk ? base58(fromHex(sk)) : null;
  }, []);

  const forget = useCallback(async () => {
    await secure.del(SK);
    await kv.clearAll();
    setAccount(null);
  }, []);

  const value = useMemo(
    () => ({ ready, account, walletAvailable, createLocal, importLocal, connect, backupKey, forget }),
    [ready, account, createLocal, importLocal, connect, backupKey, forget],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("Falta AccountProvider");
  return ctx;
}

export const shortKey = (pk: PublicKey | string) => {
  const s = typeof pk === "string" ? pk : pk.toBase58();
  return `${s.slice(0, 4)}…${s.slice(-4)}`;
};
