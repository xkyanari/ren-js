import BigNumber from "bignumber.js";

import { utils } from "./internal";
import { ChainTransaction } from "./types/chain";


export const decodeRenVMSelector = (
    selector: string,
    assetChain: string,
): {
    asset: string;
    from: string;
    to: string;
} => {
    const regex =
        
        
        
        /^([a-zA-Z_]+)\/(?:(?:(?:from([a-zA-Z]+?(?=_to)))\_(?:to([a-zA-Z]+))?)|(?:from([a-zA-Z]+))|(?:to([a-zA-Z]+)))$/;
    const match = regex.exec(selector);
    if (!match) {
        throw new Error(`Invalid selector format '${selector}'.`);
    }
    const [_, asset, burnAndMintFrom, burnAndMintTo, burnFrom, mintTo] = match;
    return {
        asset,
        from: burnAndMintFrom || burnFrom || assetChain,
        to: burnAndMintTo || mintTo || assetChain,
    };
};

export const EMPTY_SIGNATURE =
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
export const isEmptySignature = (sig: Uint8Array): boolean =>
    utils.toURLBase64(sig) === EMPTY_SIGNATURE;


export const normalizeSignature = (signature: Uint8Array): Uint8Array => {
    utils.assertType<Uint8Array>("Uint8Array", { signature });

    
    if (isEmptySignature(signature)) {
        return signature;
    }

    const r: Uint8Array = signature.slice(0, 32);
    const s: Uint8Array = signature.slice(32, 64);
    let v: number = signature.slice(64, 65)[0];

    let sBN = new BigNumber(utils.Ox(s), 16);

    
    v = ((v || 0) % 27) + 27;

    
    const secp256k1n = new BigNumber(
        "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141",
        16,
    );

    
    
    
    if (sBN.gt(secp256k1n.div(2))) {
        
        sBN = secp256k1n.minus(sBN);
        
        v = v === 27 ? 28 : 27;
    }

    return utils.concat([r, utils.toNBytes(sBN, 32), new Uint8Array([v])]);
};


export const populateChainTransaction = ({
    partialTx,
    chain,
    txHashToBytes,
    txHashFromBytes,
    explorerLink,
    defaultTxindex,
}: {
    partialTx: Partial<ChainTransaction> &
        ({ txid: string } | { txHash: string });
    chain: string;
    txHashToBytes: (txHash: string) => Uint8Array;
    txHashFromBytes: (bytes: Uint8Array) => string;
    explorerLink: (
        transaction: Partial<ChainTransaction> &
            ({ txid: string } | { txHash: string }),
    ) => string | undefined;
    defaultTxindex?: string;
}): ChainTransaction => {
    const maybeTxHash = partialTx.txHash;
    const txid =
        partialTx.txid ||
        (maybeTxHash && utils.toURLBase64(txHashToBytes(maybeTxHash)));
    const txHash =
        maybeTxHash ||
        (partialTx.txid && txHashFromBytes(utils.fromBase64(partialTx.txid)));
    if (!txid || !txHash) {
        throw new Error(
            `Must provide either 'txid' or 'txHash' for ${chain} transaction.`,
        );
    }
    if (partialTx.chain && partialTx.chain !== chain) {
        throw new Error(
            `Unexpected chain (expected '${chain}', got '${partialTx.chain}').`,
        );
    }
    const txindex = partialTx.txindex || defaultTxindex;
    if (!txindex) {
        throw new Error(`Must provide txindex for ${chain} transaction.`);
    }

    const tx = {
        ...partialTx,
        chain,
        txid,
        txHash,
        txindex,
    };

    return {
        ...tx,
        explorerLink: explorerLink(tx) || "",
    };
};
