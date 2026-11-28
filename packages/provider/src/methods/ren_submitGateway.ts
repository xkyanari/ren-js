import {
    Marshalled,
    PackPrimitive,
    PackTypeDefinition,
    TypedPackValue,
} from "@renproject/utils";

export interface SubmitGatewayInput {
    version: string;
    selector: string;
    in: SubmitGateway;
}

export const submitGatewayType: PackTypeDefinition = {
    struct: [
        {
            payload: PackPrimitive.Bytes,
        },
        {
            phash: PackPrimitive.Bytes32,
        },
        {
            to: PackPrimitive.Str,
        },
        {
            nonce: PackPrimitive.Bytes32,
        },
        {
            nhash: PackPrimitive.Bytes32,
        },
        {
            gpubkey: PackPrimitive.Bytes,
        },
        {
            ghash: PackPrimitive.Bytes32,
        },
    ],
};

export type SubmitGateway = TypedPackValue<
    
    typeof submitGatewayType,
    
    {
        amount: Marshalled<PackPrimitive.U256>;
        ghash: Marshalled<PackPrimitive.Bytes32>; 
        gpubkey: Marshalled<PackPrimitive.Bytes>; 
        nhash: Marshalled<PackPrimitive.Bytes32>; 
        nonce: Marshalled<PackPrimitive.Bytes32>; 
        payload: Marshalled<PackPrimitive.Bytes>; 
        phash: Marshalled<PackPrimitive.Bytes32>; 
        to: Marshalled<PackPrimitive.Str>; 
        txid: Marshalled<PackPrimitive.Bytes>;
        txindex: Marshalled<PackPrimitive.U32>;
    }
>;

export type ParamsSubmitGateway = {
    gateway: string;
    tx: SubmitGatewayInput;
};
