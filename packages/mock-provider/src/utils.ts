import { utils } from "@renproject/utils";


export const randomBytes = (bytes: number): Uint8Array => {
    try {
        
        
        if (window) {
            const uints = new Uint32Array(bytes / 4); 
            
            
            window.crypto.getRandomValues(uints);
            let str = "";
            for (const uint of uints) {
                str +=
                    "0".repeat(8 - uint.toString(16).length) +
                    String(uint.toString(16));
            }
            return utils.fromHex(str);
        }
    } catch (error: unknown) {
        
    }
    
    const crypto = require("crypto") as {
        randomBytes: (length: number) => Uint8Array;
    };
    return crypto.randomBytes(bytes);
};



























