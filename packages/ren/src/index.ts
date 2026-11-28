import { RenVMProvider } from "@renproject/provider";
import {
    assertType,
    Chain,
    ErrorWithCode,
    RenJSError,
    RenNetwork,
    RenVMShard,
} from "@renproject/utils";

import { Gateway } from "./gateway";
import { GatewayTransaction } from "./gatewayTransaction";
import { GatewayParams, TransactionParams } from "./params";
import { RenJSConfig } from "./utils/config";
import { defaultTransactionHandler } from "./utils/defaultTransactionHandler";
import { estimateTransactionFee, GatewayFees } from "./utils/fees";

export { Gateway } from "./gateway";
export { GatewayTransaction } from "./gatewayTransaction";
export { GatewayFees } from "./utils/fees";
export { RenVMTxSubmitter } from "./renVMTxSubmitter";


export class RenJS {
    
    public static Networks = RenNetwork;

    
    public static defaultTransactionHandler = defaultTransactionHandler;

    
    public readonly chains: { [chain: string]: Chain } = {};

    
    public readonly provider: RenVMProvider;

    private readonly _config: RenJSConfig;

    
    public constructor(
        providerOrNetwork:
            | RenNetwork
            | `${RenNetwork}`
            | RenVMProvider
            | string = RenNetwork.Mainnet,
        config?: RenJSConfig,
    ) {
        this._config = config || {};

        this.provider =
            typeof providerOrNetwork === "string"
                ? new RenVMProvider(providerOrNetwork, this._config.logger)
                : providerOrNetwork;
    }

    
    public withChains = <T extends Chain[]>(...chains: T): this => {
        for (const chain of chains) {
            this.chains[chain.chain] = chain;
        }
        return this;
    };
    public withChain = this.withChains;

    
    public getChain = <T extends Chain>(name: string): T => {
        assertType<string>("string", { name });
        if (!this.chains[name]) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Chain ${name} not found. (Must call 'renJS.withChains(${name.toLowerCase()})')`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }
        return this.chains[name] as T;
    };

    
    public getFees = async ({
        asset,
        from,
        to,
    }: {
        asset: string;
        
        from: string | { chain: string; txConfig?: any };
        
        to: string | { chain: string; txConfig?: any };
    }): Promise<GatewayFees> => {
        const fromChain = this.getChain(
            typeof from === "string" ? from : from.chain,
        );
        const toChain = this.getChain(typeof to === "string" ? to : to.chain);

        return await estimateTransactionFee(
            this.provider,
            asset,
            fromChain,
            toChain,
        );
    };

    
    public readonly selectShard = async (asset: string): Promise<RenVMShard> =>
        this.provider.selectShard(asset);

    
    public readonly gateway = async <
        
        FromPayload extends { chain: string; txConfig?: any } = any,
        
        ToPayload extends { chain: string; txConfig?: any } = any,
    >(
        params: GatewayParams<FromPayload, ToPayload>,
        config: RenJSConfig = {},
    ): Promise<Gateway<FromPayload, ToPayload>> =>
        new Gateway<FromPayload, ToPayload>(
            this.provider,
            this.getChain(params.from.chain),
            this.getChain(params.to.chain),
            
            {
                ...params,
                from: { ...params.from },
                to: { ...params.to },
                ...(params.shard ? { shard: { ...params.shard } } : {}),
            },
            {
                ...this._config,
                ...config,
            },
        ).initialize();

    
    public readonly gatewayTransaction = async <
        
        ToPayload extends { chain: string; txConfig?: any } = {
            chain: string;
        },
    >(
        params: TransactionParams<ToPayload>,
        config?: RenJSConfig,
    ): Promise<GatewayTransaction<ToPayload>> =>
        new GatewayTransaction<ToPayload>(
            this.provider,
            this.getChain(params.fromTx.chain),
            this.getChain(params.to.chain),
            
            {
                ...params,
                fromTx: { ...params.fromTx },
                to: { ...params.to },
                ...(params.shard ? { shard: { ...params.shard } } : {}),
            },
            undefined,
            {
                ...this._config,
                ...config,
            },
        ).initialize();
}

export default RenJS;
