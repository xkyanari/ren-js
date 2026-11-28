import {
    blob,
    Layout,
    offset,
    seq,
    struct,
    u16,
    u32,
    u8,
    UInt,
} from "@solana/buffer-layout";





export interface BurnLog {
    amount_section: Uint8Array;
    recipient_len: number;
    recipient: Uint8Array;
}

export const BurnLogLayoutV0: Layout<BurnLog> = struct([
    
    blob(32, "amount_section"),
    u8("recipient_len"),
    
    blob(32, "recipient"),
]);

export const BurnLogLayout: Layout<BurnLog> = struct([
    
    blob(32, "amount_section"),
    u8("recipient_len"),
    
    blob(64, "recipient"),
]);

interface MintLog {
    is_initialized: number;
}

export const MintLogLayout: Layout<MintLog> = struct([u8("is_initialized")]);

export interface RenVmMsg {
    p_hash: Uint8Array;
    amount: Uint8Array; 
    token: Uint8Array;
    to: Uint8Array;
    n_hash: Uint8Array;
}

export const RenVMMessageLayout: Layout<RenVmMsg> = struct([
    
    blob(32, "p_hash"),
    
    blob(32, "amount"),
    
    blob(32, "token"),
    
    blob(32, "to"),
    
    blob(32, "n_hash"),
]);

export interface Gateway {
    is_initialized: number;
    
    
    renvm_authority: Uint8Array;
    
    selector_hash: Uint8Array;
    
    
    burn_count: Uint8Array;
    
    underlying_decimals: number;
}

export const GatewayLayout: Layout<Gateway> = struct([
    
    u8("is_initialized"),
    
    blob(20, "renvm_authority"),
    
    blob(32, "selectors"),
    
    blob(8, "burn_count"),
    
    u8("underlying_decimals"),
]);

export const GatewayStateKey = "GatewayStateV0.1.4";

export interface GatewayRegistryState {
    is_initialized: number;
    
    owner: Uint8Array;
    
    count: Uint8Array;
    
    selectors: {
        length: number;
        values: Uint8Array[];
    };
    
    gateways: {
        length: number;
        values: Uint8Array[];
    };
}

export const GatewayRegistryStateKey = "GatewayRegistryState";

const vec = <T>(type: Layout<T>, name: string) => {
    const length = u32("length");
    return struct<{
        length: number;
        values: T[];
    }>([length, seq(type, offset(length, -length.span), "values")], name);
};

export const GatewayRegistryLayout: Layout<GatewayRegistryState> = struct([
    
    u8("is_initialized"),
    
    blob(32, "owner"),
    
    blob(8, "count"),
    
    vec(blob(32), "selectors"),
    
    vec(blob(32), "gateways"),
]);

export const SECP256K1_INSTRUCTION_LAYOUT = struct<UInt>([
    u8("numSignatures"),
    u16("signatureOffset"),
    u8("signatureInstructionIndex"),
    u16("ethAddressOffset"),
    u8("ethAddressInstructionIndex"),
    u16("messageDataOffset"),
    u16("messageDataSize"),
    u8("messageInstructionIndex"),
    blob(21, "ethAddress"),
    blob(64, "signature"),
    u8("recoveryId"),
]);



























