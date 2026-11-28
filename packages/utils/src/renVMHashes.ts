import BigNumber from "bignumber.js";

import { utils } from "./internal";
import { pack, TypedPackValue } from "./libraries/pack";




export const generatePHash = utils.keccak256;


export const generateSHash = (selector: string): Uint8Array => {
    utils.assertType<string>("string", { selector });

    const encoder = new TextEncoder();
    const toSelector: Uint8Array = encoder.encode(
        selector.replace(/\/.*To/, "/to"),
    );
    return utils.keccak256(toSelector);
};


export const generateGHash = (
    pHash: Uint8Array,
    sHash: Uint8Array,
    to: Uint8Array,
    nonce: Uint8Array,
): Uint8Array => {
    utils.assertType<Uint8Array>("Uint8Array", { pHash, nonce, sHash, to });

    return utils.keccak256(pHash, sHash, to, nonce);
};


export const generateNHash = (
    nonce: Uint8Array,
    txid: Uint8Array,
    txindex: string,
): Uint8Array => {
    utils.assertType<Uint8Array>("Uint8Array", { nonce, txid });
    utils.assertType<string>("string", { txindex });

    return utils.keccak256(nonce, txid, utils.toNBytes(txindex, 4));
};


export const generateSighash = (
    pHash: Uint8Array,
    amount: BigNumber,
    to: Uint8Array,
    sHash: Uint8Array,
    nHash: Uint8Array,
): Uint8Array => {
    utils.assertType<Uint8Array>("Uint8Array", { pHash, nHash, sHash, to });
    utils.assertType<BigNumber>("BigNumber", { amount });

    if (pHash.length !== 32) {
        throw new Error(
            `Invalid pHash length - ${pHash.length} instead of 32.`,
        );
    }

    if (sHash.length !== 32) {
        throw new Error(
            `Invalid pHash length - ${sHash.length} instead of 32.`,
        );
    }

    if (nHash.length !== 32) {
        throw new Error(
            `Invalid pHash length - ${nHash.length} instead of 32.`,
        );
    }

    const encoded = utils.concat([
        pHash,
        utils.toNBytes(amount, 32),
        sHash,
        utils.padUint8Array(to, 32),
        nHash,
    ]);

    return utils.keccak256(encoded);
};


export const generateTransactionHash = (
    version: string,
    selector: string,
    packValue: TypedPackValue,
): Uint8Array => {
    utils.assertType<string>("string", { version, selector });
    return utils.sha256(
        pack.binaryMarshal.encodeString(version),
        pack.binaryMarshal.encodeString(selector),
        pack.binaryMarshal.encodeTypedPackValue(packValue),
    );
};
