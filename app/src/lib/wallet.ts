// Web: no hay Mobile Wallet Adapter. La variante de Android está en wallet.native.ts.
import type { PublicKey, Transaction } from "@solana/web3.js";

export const walletAvailable = false;

export async function connectWallet(): Promise<PublicKey> {
  throw new Error("Conectar una wallet instalada solo está disponible en la app de Android");
}

export async function signWithWallet(_tx: Transaction): Promise<Transaction> {
  throw new Error("Conectar una wallet instalada solo está disponible en la app de Android");
}
