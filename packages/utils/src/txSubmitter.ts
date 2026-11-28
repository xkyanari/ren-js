import { ErrorWithCode, RenJSError } from "./errors";
import { isDefined, newPromiEvent } from "./internal/common";
import { sleep } from "./internal/sleep";
import { Chain, ChainTransaction, SyncOrPromise } from "./types/chain";
import {
    eventEmitter,
    EventEmitterTyped,
    PromiEvent,
} from "./types/eventEmitter";

export enum ChainTransactionStatus {
    
    
    Ready = "ready",
    
    
    
    Confirming = "confirming",
    
    
    Done = "done",
    
    Reverted = "reverted",
}

export interface ChainTransactionProgress {
    chain: string;
    status: ChainTransactionStatus;
    target: number;
    confirmations?: number;
    transaction?: ChainTransaction;

    
    revertReason?: string;

    
    replaced?: ChainTransaction;
}

export interface TxWaiter<
    Progress extends ChainTransactionProgress = ChainTransactionProgress,
> {
    
    chain: string;

    
    
    progress: Progress;

    
    eventEmitter: EventEmitterTyped<{
        progress: [Progress];
    }>;

    setTransaction(
        chainTransaction: ChainTransaction,
    ): SyncOrPromise<ChainTransactionProgress>;

    
    
    submit?(
        
        params?: { overrides?: { [key: string]: any }; txConfig?: any },
    ): PromiEvent<
        Progress,
        {
            progress: [Progress];
        }
    >;

    export?(params?: {
        
        overrides?: { [key: string]: any };
        
        txConfig?: any;
        
    }): SyncOrPromise<any>;

    
    wait(targetOverride?: number): PromiEvent<
        Progress,
        {
            progress: [Progress];
        }
    >;
}


export interface TxSubmitter<
    Progress extends ChainTransactionProgress = ChainTransactionProgress,
    TxConfig = {},
    TxExport = {},
> extends TxWaiter<Progress> {
    
    submit(params?: {
        
        overrides?: { [key: string]: any };
        txConfig?: TxConfig;
    }): PromiEvent<
        Progress,
        {
            progress: [Progress];
        }
    >;

    
    export(params?: {
        
        overrides?: { [key: string]: any };
        txConfig?: TxConfig;
    }): SyncOrPromise<TxExport>;
}


export class TxWaiterProxy {
    private _txWaiter: TxWaiter;
    private _transaction: ChainTransaction;
    private _eventEmitter: EventEmitterTyped<{
        progress: [ChainTransactionProgress];
    }>;

    public constructor(txWaiter: TxWaiter, transaction: ChainTransaction) {
        this._txWaiter = txWaiter;
        this._transaction = transaction;
        this._eventEmitter = eventEmitter();

        txWaiter.eventEmitter.on("progress", (progress) => {
            this._eventEmitter.emit("progress", {
                ...progress,
                transaction: this._transaction,
            });
        });

        return new Proxy(this, {
            
            get: this.proxyHandler,
        });
    }

    public _wait = (
        target?: number,
    ): PromiEvent<
        ChainTransactionProgress,
        {
            progress: [ChainTransactionProgress];
        }
    > => {
        const promiEvent = newPromiEvent<
            ChainTransactionProgress,
            {
                progress: [ChainTransactionProgress];
            }
        >(this._eventEmitter);

        (async (): Promise<ChainTransactionProgress> => {
            return await this._txWaiter.wait(target);
        })()
            .then(promiEvent.resolve)
            .catch(promiEvent.reject);

        return promiEvent;
    };

    
    public proxyHandler = (target: TxWaiterProxy, name: string): unknown => {
        if (name === "transaction") {
            return target._transaction;
        }

        if (name === "progress") {
            return {
                ...target._txWaiter[name],
                transaction: target._transaction,
            };
        }

        if (name === "eventEmitter") {
            return target._eventEmitter;
        }

        if (name === "wait") {
            return target._wait.bind(target);
        }

        return target._txWaiter[name];
    };
}


export class DefaultTxWaiter implements TxWaiter {
    private _chain: Chain;

    public chain: string;
    public progress: ChainTransactionProgress;
    public eventEmitter: EventEmitterTyped<{
        progress: [ChainTransactionProgress];
    }>;
    private _onFirstProgress?: (tx: ChainTransaction) => SyncOrPromise<void>;

    private updateProgress = (
        progress: Partial<ChainTransactionProgress>,
    ): ChainTransactionProgress => {
        this.progress = {
            ...this.progress,
            ...progress,
        };
        this.eventEmitter.emit("progress", this.progress);
        return this.progress;
    };

    
    public constructor({
        chainTransaction,
        chain,
        target,
        onFirstProgress,
    }: {
        chainTransaction?: ChainTransaction;
        chain: Chain;
        target: number;
        onFirstProgress?: (tx: ChainTransaction) => SyncOrPromise<void>;
    }) {
        this._chain = chain;
        this._onFirstProgress = onFirstProgress;

        this.chain = chain.chain;
        this.eventEmitter = eventEmitter();

        this.progress = {
            chain: chain.chain,
            status:
                chainTransaction && chainTransaction.txid === ""
                    ? ChainTransactionStatus.Done
                    : ChainTransactionStatus.Confirming,
            target,
            ...(chainTransaction ? { transaction: chainTransaction } : {}),
        };
    }

    
    public setTransaction = (
        chainTransaction: ChainTransaction,
    ): ChainTransactionProgress => {
        return this.updateProgress({
            transaction: chainTransaction,
            status:
                chainTransaction && chainTransaction.txid === ""
                    ? ChainTransactionStatus.Done
                    : ChainTransactionStatus.Confirming,
        });
    };

    public wait = (
        target?: number,
    ): PromiEvent<
        ChainTransactionProgress,
        {
            progress: [ChainTransactionProgress];
        }
    > => {
        const promiEvent = newPromiEvent<
            ChainTransactionProgress,
            {
                progress: [ChainTransactionProgress];
            }
        >(this.eventEmitter);

        (async (): Promise<ChainTransactionProgress> => {
            const tx = this.progress.transaction;
            if (!tx) {
                throw new Error(`Must call ".submit" first.`);
            }

            target = isDefined(target) ? target : this.progress.target;

            
            
            
            
            
            if (tx.txid === "") {
                this.updateProgress({
                    ...this.progress,
                    confirmations: target,
                    status: ChainTransactionStatus.Done,
                });
                return this.progress;
            }

            let currentConfidenceRatio = -1;
            while (true) {
                try {
                    const confidence = (
                        await this._chain.transactionConfidence(tx)
                    ).toNumber();

                    const confidenceRatio =
                        target === 0 ? 1 : confidence / target;

                    
                    if (confidenceRatio > currentConfidenceRatio) {
                        if (this._onFirstProgress) {
                            await this._onFirstProgress(tx);
                            this._onFirstProgress = undefined;
                        }
                        if (confidenceRatio >= 1) {
                            
                            this.updateProgress({
                                ...this.progress,
                                confirmations: confidence,
                                status: ChainTransactionStatus.Done,
                            });
                            break;
                        } else {
                            
                            currentConfidenceRatio = confidenceRatio;
                            this.updateProgress({
                                ...this.progress,
                                confirmations: confidence,
                            });
                        }
                    }
                } catch (error: unknown) {
                    this.updateProgress({
                        ...this.progress,
                        status: ChainTransactionStatus.Reverted,
                    });
                    if (
                        ErrorWithCode.isErrorWithCode(error) &&
                        error.code === RenJSError.CHAIN_TRANSACTION_REVERTED
                    ) {
                        throw error;
                    }
                    console.error(error);
                }
                await sleep(15 * sleep.SECONDS);
            }

            return this.progress;
        })()
            .then(promiEvent.resolve)
            .catch(promiEvent.reject);

        return promiEvent;
    };
}
