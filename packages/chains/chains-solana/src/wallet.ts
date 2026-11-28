import { PublicKey, Transaction } from "@solana/web3.js";


export type Wallet = {
    signTransaction(transaction: Transaction): Promise<Transaction>;
    publicKey: PublicKey;
};
