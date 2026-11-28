import { sha256 as createSha256 } from "@noble/hashes/sha256";
import { keccak_256 as createKeccak256 } from "@noble/hashes/sha3";

import { assertType } from "./assert";
import { concat } from "./common";


export const keccak256 = (...msg: Uint8Array[]): Uint8Array => {
    assertType<Uint8Array[]>("Uint8Array[]", { msg });
    return new Uint8Array(createKeccak256(concat(msg)));
};


export const sha256 = (...msg: Uint8Array[]): Uint8Array => {
    assertType<Uint8Array[]>("Uint8Array[]", { msg });
    return new Uint8Array(createSha256(concat(msg)));
};
