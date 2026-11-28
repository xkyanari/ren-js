import { utils } from "@renproject/utils";


export const txHashToBytes = (txHash: string): Uint8Array => {
    return utils.fromHex(txHash);
};


export const txHashFromBytes = (bytes: Uint8Array): string => {
    return utils.toHex(bytes).toUpperCase();
};
