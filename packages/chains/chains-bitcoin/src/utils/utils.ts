import { ripemd160 as createRipemd160 } from "@noble/hashes/ripemd160";
import { assertType, utils } from "@renproject/utils";
import { bech32 } from "bech32";
import base58 from "bs58";

import {
    BitcoinNetworkConfig,
    BitcoinNetworkConfigMap,
    BitcoinNetworkInput,
    isBitcoinNetworkConfig,
} from "./types";

export const addressToBytes = (address: string): Uint8Array => {
    
    
    try {
        const [type, ...words] = bech32.decode(address).words;
        return utils.concat([
            new Uint8Array([type]),
            new Uint8Array(bech32.fromWords(words)),
        ]);
    } catch (error: unknown) {
        try {
            return new Uint8Array(base58.decode(address));
        } catch (internalError) {
            throw new Error(`Unrecognized address format "${address}".`);
        }
    }
};

export const StandardBitcoinExplorer = (
    baseUrl: string,
): BitcoinNetworkConfig["explorer"] => ({
    url: baseUrl,
    address: (address: string) =>
        `${baseUrl.replace(/\/$/, "")}/address/${address}`,
    transaction: (transaction: string) =>
        `${baseUrl.replace(/\/$/, "")}/tx/${transaction || ""}`,
});

export const SoChainExplorer = (
    chainPath: string,
    chainId: string,
): BitcoinNetworkConfig["explorer"] => ({
    url: `https://sochain.com/${chainPath}`,
    address: (address: string) =>
        `https://sochain.com/address/${chainId}/${address}`,
    transaction: (transaction: string) =>
        `https://sochain.com/tx/${chainId}/${transaction}`,
});

export const resolveBitcoinNetworkConfig = (
    configMap: BitcoinNetworkConfigMap,
    renNetwork: BitcoinNetworkInput,
): BitcoinNetworkConfig => {
    let networkConfig: BitcoinNetworkConfig | undefined;
    if (renNetwork && isBitcoinNetworkConfig(renNetwork)) {
        networkConfig = renNetwork;
    } else {
        networkConfig = configMap[renNetwork];
    }

    if (!networkConfig) {
        throw new Error(
            `Unsupported network '${String(
                renNetwork
                    ? typeof renNetwork === "string"
                        ? renNetwork
                        : renNetwork.selector
                    : renNetwork,
            )}'. Valid options are 'mainnet', 'testnet' or a BitcoinNetworkConfig object.`,
        );
    }

    return networkConfig;
};


export const ripemd160 = (...msg: Uint8Array[]): Uint8Array => {
    assertType<Uint8Array[]>("Uint8Array[]", { msg });
    return new Uint8Array(createRipemd160(utils.concat(msg)));
};


export const hash160 = (...msg: Uint8Array[]): Uint8Array => {
    assertType<Uint8Array[]>("Uint8Array[]", { msg });
    return ripemd160(utils.sha256(utils.concat(msg)));
};


export const txHashToBytes = (txHash: string): Uint8Array => {
    return utils.fromHex(txHash).reverse();
};


export const txHashFromBytes = (bytes: Uint8Array): string => {
    
    
    return utils.toHex(new Uint8Array(bytes).reverse());
};
