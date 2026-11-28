import { Marshalled, PackPrimitive, PackStructType } from "@renproject/utils";

export const renVMBlockType: PackStructType = {
    struct: [
        { height: PackPrimitive.U64 },
        { hash: PackPrimitive.Bytes },
        { parentHash: PackPrimitive.Bytes },
        { commitment: { list: PackPrimitive.Bytes } },
        { timestamp: PackPrimitive.U64 },
        { round: PackPrimitive.U64 },
        { stateRoot: PackPrimitive.Bytes },
        { intrinsicTxs: { list: PackPrimitive.Bytes } },
        { extrinsicTxs: { list: PackPrimitive.Bytes } },
    ],
};

export interface MarshalledRenVMBlock {
    height: Marshalled<PackPrimitive.U64>;
    hash: Marshalled<PackPrimitive.Bytes>;
    parentHash: Marshalled<PackPrimitive.Bytes>;
    commitment: Array<Marshalled<PackPrimitive.Bytes>>;
    timestamp: Marshalled<PackPrimitive.U64>;
    round: Marshalled<PackPrimitive.U64>;
    stateRoot: Marshalled<PackPrimitive.Bytes>;
    intrinsicTxs: Array<Marshalled<PackPrimitive.Bytes>>;
    extrinsicTxs: Array<Marshalled<PackPrimitive.Bytes>>;
}


export interface ParamsQueryBlock {
    
    
    blockHeight?: Marshalled<PackPrimitive.U64>;
}


export interface ParamsQueryBlocks {
    
    
    blockHeight?: Marshalled<PackPrimitive.U64>;
    
    
    n?: Marshalled<PackPrimitive.U64>;
}


export interface ResponseQueryBlock {
    block: MarshalledRenVMBlock; 
}


export interface ResponseQueryBlocks {
    blocks: MarshalledRenVMBlock[]; 
}
