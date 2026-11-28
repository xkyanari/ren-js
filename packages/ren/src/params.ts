import {
    InputChainTransaction,
    RenVMShard,
    UrlBase64String,
} from "@renproject/utils";


export interface GatewayParams<
    
    FromPayload extends { chain: string; txConfig?: any } = any,
    
    ToPayload extends { chain: string; txConfig?: any } = any,
> {
    
    asset: string;

    
    from: FromPayload;

    
    to: ToPayload;

    
    nonce?: UrlBase64String | number;

    
    shard?: RenVMShard;

    
    tag?: string;
}

export interface TransactionParams<
    
    ToPayload extends { chain: string; txConfig?: any } = {
        chain: string;
    },
> {
    
    asset: string;

    
    to: ToPayload;

    
    fromTx: InputChainTransaction;

    
    shard?: GatewayParams["shard"];

    
    nonce?: GatewayParams["nonce"];
}
