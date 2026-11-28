import { RenVMProvider } from "@renproject/provider";
import {
    Chain,
    ChainTransactionProgress,
    DefaultTxWaiter,
    ErrorWithCode,
    generateGHash,
    generatePHash,
    generateSHash,
    InputChainTransaction,
    InputType,
    isContractChain,
    isDepositChain,
    OutputType,
    RenJSError,
    TxSubmitter,
    TxWaiter,
    utils,
} from "@renproject/utils";
import { OrderedMap } from "immutable";

import { GatewayTransaction } from "./gatewayTransaction";
import { GatewayParams, TransactionParams } from "./params";
import { defaultRenJSConfig, RenJSConfig } from "./utils/config";
import { estimateTransactionFee, GatewayFees } from "./utils/fees";
import { getInputAndOutputTypes } from "./utils/inputAndOutputTypes";
import { TransactionEmitter } from "./utils/transactionEmitter";


export class Gateway<
    
    FromPayload extends { chain: string; txConfig?: any } = any,
    
    ToPayload extends { chain: string; txConfig?: any } = any,
> {
    
    public readonly params: GatewayParams<FromPayload, ToPayload>;

    
    public readonly fromChain: Chain;

    
    public readonly toChain: Chain;

    
    public readonly provider: RenVMProvider;

    
    public readonly config: typeof defaultRenJSConfig & RenJSConfig;

    
    public gatewayAddress: string | undefined;

    
    public inSetup: { [key: string]: TxSubmitter | TxWaiter } = {};

    
    public in:
        | TxSubmitter<ChainTransactionProgress, FromPayload["txConfig"]>
        | TxWaiter
        | undefined;

    
    public transactions: OrderedMap<
        string,
        GatewayTransaction<ToPayload> | Promise<GatewayTransaction<ToPayload>>
    > = OrderedMap<
        string,
        GatewayTransaction<ToPayload> | Promise<GatewayTransaction<ToPayload>>
    >();

    
    public eventEmitter: TransactionEmitter<ToPayload> =
        new TransactionEmitter<ToPayload>(() =>
            this.transactions
                
                

                
                .filter((tx) => (tx as any).then === undefined)
                .map((tx) => tx as GatewayTransaction<ToPayload>)
                .valueSeq()
                .toArray(),
        );

    
    

    private _selector: string | undefined;
    
    public get selector(): string {
        return this._defaultGetter("_selector") || this._selector;
    }

    private _gHash: Uint8Array | undefined;
    
    public get gHash(): Uint8Array {
        return this._defaultGetter("_gHash") || this._gHash;
    }

    private _pHash: Uint8Array | undefined;
    
    public get pHash(): Uint8Array {
        return this._defaultGetter("_pHash") || this._pHash;
    }

    private _fees: GatewayFees | undefined;
    
    public get fees(): GatewayFees {
        return this._defaultGetter("_fees") || this._fees;
    }

    private _inputType: InputType | undefined;
    
    public get inputType(): InputType {
        return this._defaultGetter("_inputType") || this._inputType;
    }

    private _outputType: OutputType | undefined;
    
    public get outputType(): OutputType {
        return this._defaultGetter("_outputType") || this._outputType;
    }

    private _inConfirmationTarget: number | undefined;
    
    public get inConfirmationTarget(): number {
        return (
            this._defaultGetter("_inConfirmationTarget") ||
            this._inConfirmationTarget
        );
    }

    
    public constructor(
        renVM: RenVMProvider,
        fromChain: Chain,
        toChain: Chain,
        params: GatewayParams<FromPayload, ToPayload>,
        config: RenJSConfig = {},
    ) {
        this.params = { ...params };
        this.fromChain = fromChain;
        this.toChain = toChain;
        this.provider = renVM;

        this.config = {
            ...defaultRenJSConfig,
            ...config,
        };

        {
            
            this.config.logger.debug(
                "gateway created:",
                String(renVM.endpointOrProvider),
                fromChain.chain,
                toChain.chain,
                this.params,
                config,
            );
        }
    }

    
    public initialize = async (): Promise<Gateway<FromPayload, ToPayload>> => {
        const { to, asset, from } = this.params;

        const { inputType, outputType, selector } =
            await getInputAndOutputTypes({
                asset,
                fromChain: this.fromChain,
                toChain: this.toChain,
            });

        this._inputType = inputType;
        this._outputType = outputType;
        this._selector = selector;

        if (
            this.outputType === OutputType.Release &&
            !isContractChain(this.fromChain)
        ) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Cannot release from non-contract chain ${this.fromChain.chain}`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }

        if (
            this.outputType === OutputType.Mint &&
            !isContractChain(this.toChain)
        ) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Cannot mint ${asset} to non-contract chain ${this.toChain.chain}`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }

        const [
            fees,
            confirmationTarget,
            shard,
            payload,
            isDepositAssetOnFromChain,
        ] = await Promise.all([
            estimateTransactionFee(
                this.provider,
                asset,
                this.fromChain,
                this.toChain,
            ),
            this.provider.getConfirmationTarget(this.fromChain.chain),
            (async () => {
                if (utils.isDefined(this.params.shard)) {
                    return this.params.shard;
                }
                if (
                    this.inputType === InputType.Lock &&
                    isDepositChain(this.fromChain) &&
                    (await this.fromChain.isDepositAsset(asset))
                ) {
                    return await this.provider.selectShard(this.params.asset);
                } else {
                    return {
                        gPubKey: "",
                    };
                }
            })(),
            this.toChain.getOutputPayload(
                asset,
                this.inputType,
                this.outputType,
                to,
            ),
            isDepositChain(this.fromChain) &&
                this.fromChain.isDepositAsset(this.params.asset),
        ]);

        this._fees = fees;

        
        
        
        if (!(await this.provider.selectorWhitelisted(selector))) {
            throw new Error(
                `Unable to bridge ${asset} from ${from.chain} to ${to.chain}: Selector ${selector} not whitelisted.`,
            );
        }

        if (payload) {
            this._pHash = generatePHash(payload.payload);
        }

        this.params.shard = shard;
        this._inConfirmationTarget = confirmationTarget;

        

        const sHash = generateSHash(
            `${this.params.asset}/to${this.params.to.chain}`,
        );

        if (isDepositChain(this.fromChain) && isDepositAssetOnFromChain) {
            try {
                if (!isContractChain(this.toChain)) {
                    throw new Error(
                        `Cannot mint ${asset} to non-contract chain ${this.toChain.chain}.`,
                    );
                }

                if (!payload) {
                    throw new Error(`No target payload set.`);
                }

                if (!this.params.shard) {
                    throw new ErrorWithCode(
                        `RenVM shard not selected.`,
                        RenJSError.INTERNAL_ERROR,
                    );
                }

                
                const nonce =
                    typeof this.params.nonce === "string"
                        ? utils.fromBase64(this.params.nonce)
                        : utils.toNBytes(this.params.nonce || 0, 32);

                const gHash = generateGHash(
                    this.pHash,
                    sHash,
                    payload.toBytes,
                    nonce,
                );
                this._gHash = gHash;
                const gPubKey = utils.fromBase64(this.params.shard.gPubKey);
                this.config.logger.debug("gPubKey:", utils.Ox(gPubKey));

                if (!gPubKey || gPubKey.length === 0) {
                    throw ErrorWithCode.updateError(
                        new Error("Unable to fetch RenVM shard public key."),
                        RenJSError.NETWORK_ERROR,
                    );
                }

                if (!gHash || gHash.length === 0) {
                    throw new Error(
                        "Invalid gateway hash being passed to gateway address generation.",
                    );
                }

                if (!asset || asset.length === 0) {
                    throw new Error(
                        "Invalid asset being passed to gateway address generation.",
                    );
                }

                const gatewayAddress =
                    await this.fromChain.createGatewayAddress(
                        this.params.asset,
                        this.params.from,
                        gPubKey,
                        gHash,
                    );
                this.gatewayAddress = gatewayAddress;

                const gatewayDetails = {
                    selector,
                    payload: payload.payload,
                    pHash: this.pHash,
                    to: payload.to,
                    nonce: nonce,
                    nHash: utils.fromBase64(
                        "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
                    ),
                    gPubKey: gPubKey,
                    gHash: gHash,
                };

                
                
                void utils
                    .POST(
                        "https://validate-mint.herokuapp.com/",
                        JSON.stringify({
                            gateway: gatewayAddress,
                            gatewayDetails,
                        }),
                    )
                    .catch(() => {
                        
                    });

                try {
                    
                    await utils.tryNTimes(async () => {
                        await this.provider.submitGateway(
                            gatewayAddress,
                            gatewayDetails,
                        );
                    }, 5);
                } catch (error: unknown) {
                    throw new ErrorWithCode(
                        `Error submitting gateway details: ${utils.extractError(
                            error,
                        )}`,
                        RenJSError.GATEWAY_SUBMISSION_FAILED,
                    );
                }

                this.config.logger.debug(
                    "gateway address:",
                    this.gatewayAddress,
                );
            } catch (error: unknown) {
                throw ErrorWithCode.updateError(
                    error,
                    (error as ErrorWithCode).code || RenJSError.INTERNAL_ERROR,
                );
            }

            
            this._watchForDeposits().catch(this.config.logger.error);
        }

        if (isContractChain(this.fromChain)) {
            const processInput = (input: InputChainTransaction) => {
                
                this.processDeposit(input).catch(this.config.logger.error);
            };

            
            const removeInput = () => {};

            let inSetup;
            [this.in, inSetup] = await Promise.all([
                this.fromChain.getInputTx(
                    this.inputType,
                    this.outputType,
                    asset,
                    from,
                    () => ({
                        toChain: to.chain,
                        toPayload: payload,
                        gatewayAddress: this.gatewayAddress,
                    }),
                    this.inConfirmationTarget,
                    processInput,
                    removeInput,
                ),
                this.fromChain.getInSetup &&
                    this.fromChain.getInSetup(
                        asset,
                        this.inputType,
                        this.outputType,
                        from,
                        () => ({
                            toChain: to.chain,
                            toPayload: payload,
                            gatewayAddress: this.gatewayAddress,
                        }),
                    ),
            ]);

            if (inSetup) {
                this.inSetup = {
                    ...this.inSetup,
                    ...inSetup,
                };
            }
        }

        return this;
    };

    private addTransaction = async (
        identifier: string,
        tx:
            | GatewayTransaction<ToPayload>
            | Promise<GatewayTransaction<ToPayload>>,
    ) => {
        
        await utils.sleep(0);
        this.transactions = this.transactions.set(identifier, tx);
    };

    private removeTransaction = async (identifier: string) => {
        
        await utils.sleep(0);
        this.transactions = this.transactions.remove(identifier);
    };

    
    public processDeposit = async (
        inputTx: InputChainTransaction,
    ): Promise<GatewayTransaction<ToPayload>> => {
        const depositIdentifier = `${String(inputTx.txid)}_${String(
            inputTx.txindex,
        )}`;
        const existingTransaction = this.transactions.get(depositIdentifier);

        
        
        if (!existingTransaction) {
            const createGatewayTransaction = async () => {
                if (!utils.isDefined(this.inConfirmationTarget)) {
                    throw new Error(
                        "Gateway address must be generated before calling 'processDeposit'.",
                    );
                }

                
                
                
                const nonce = utils.toURLBase64(
                    
                    
                    inputTx.nonce
                        ? utils.fromBase64(inputTx.nonce)
                        : 
                        
                        
                        typeof this.params.nonce === "string"
                        ? utils.fromBase64(this.params.nonce)
                        : utils.toNBytes(this.params.nonce || 0, 32),
                );

                const params: TransactionParams<ToPayload> = {
                    asset: this.params.asset,
                    fromTx: inputTx,
                    to: this.params.to,

                    shard: this.params.shard,
                    nonce,
                };

                
                
                let inTx = this.in;
                if (
                    
                    !inTx ||
                    
                    (inTx.progress.transaction &&
                        (inTx.progress.transaction.txHash !== inputTx.txHash ||
                            inTx.progress.transaction.txindex !==
                                inputTx.txindex))
                ) {
                    inTx = new DefaultTxWaiter({
                        chainTransaction: inputTx,
                        chain: this.fromChain,
                        target: this.inConfirmationTarget,
                    });
                }

                const transaction = new GatewayTransaction<ToPayload>(
                    this.provider,
                    this.fromChain,
                    this.toChain,
                    params,
                    inTx,
                    this.config,
                );

                await transaction.initialize();

                this.eventEmitter.emit("transaction", transaction);
                
                this.config.logger.debug("new deposit:", inputTx);

                return transaction;
            };

            const promise = createGatewayTransaction();

            await this.addTransaction(depositIdentifier, promise);

            try {
                await this.addTransaction(depositIdentifier, await promise);
            } catch (error: unknown) {
                await this.removeTransaction(depositIdentifier);
                const message = `Error processing deposit ${
                    inputTx.txHash
                }: ${utils.extractError(error)}`;
                if (error instanceof Error) {
                    error.message = message;
                } else {
                    error = new Error(message);
                }
                throw error;
            }
        }
        
        return (await existingTransaction) as GatewayTransaction<ToPayload>;
    };

    
    public on<Event extends "transaction">(
        event: Event,
        callback: Event extends "transaction"
            ? (deposit: GatewayTransaction<ToPayload>) => void
            : never,
    ): this {
        this.eventEmitter.on(event, callback);
        return this;
    }

    

    private _defaultGetter = (name: string) => {
        if (this[name] === undefined) {
            throw new Error(
                `Must call 'initialize' before accessing '${name}'.`,
            );
        }
        return this[name];
    };

    
    private _watchForDeposits = async (): Promise<void> => {
        if (
            !this.gatewayAddress ||
            !isDepositChain(this.fromChain) ||
            !this.fromChain.watchForDeposits
        ) {
            return;
        }

        while (true) {
            try {
                const listenerCancelled = () =>
                    this.eventEmitter.listenerCount("transaction") === 0;

                
                const onDeposit = (deposit: InputChainTransaction): void => {
                    try {
                        
                        this.processDeposit(deposit).catch(
                            this.config.logger.error,
                        );
                    } catch (error: unknown) {
                        this.config.logger.error(error);
                    }
                };

                
                const cancelDeposit = () => {};

                
                
                if (listenerCancelled()) {
                    await utils.sleep(1 * utils.sleep.SECONDS);
                    continue;
                }

                await this.fromChain.watchForDeposits(
                    this.params.asset,
                    this.params.from,
                    this.gatewayAddress,
                    onDeposit,
                    cancelDeposit,
                    listenerCancelled,
                );
                
            } catch (error: unknown) {
                this.config.logger.error(utils.extractError(error));
            }

            await utils.sleep(this.config.networkDelay);
        }
    };
}
