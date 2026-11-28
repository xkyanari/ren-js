import { CID } from "multiformats";


export const txHashToBytes = (txHash: string): Uint8Array => {
    return new Uint8Array(CID.parse(txHash).bytes);
};


export const txHashFromBytes = (bytes: Uint8Array): string => {
    return CID.decode(bytes).toString();
};
