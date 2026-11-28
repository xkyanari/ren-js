

import BigNumber from "bignumber.js";

import { TxSubmitter, TxWaiter } from "../txSubmitter";
import { UrlBase64String } from "./types";

export type SyncOrPromise<T> = Promise<T> | T;

export enum InputType {
    Lock = "lock",
    Burn = "burn",
}

export enum OutputType {
    Mint = "mint",
    Release = "release",
}



export type NumericString = string;

export interface ChainTransaction {
    
    chain: string;
    
    txid: UrlBase64String;
    
    txindex: NumericString;
    
    txHash: string;
    
    explorerLink: string;
}

export interface InputChainTransaction extends ChainTransaction {
    asset: string;
    amount: string;
    toRecipient?: string;
    toChain?: string;

    nonce?: string; 
    toPayload?: string; 
}



export interface ChainCommon {
    chain: string;

    
    network: {
        
        nativeAsset?: {
            name: string;
            symbol: string;
            decimals: number;
        };

        
        averageConfirmationTime?: number;
    };

    
    
    
    assets: { [asset: string]: string };

    
    provider?: any;
    withProvider?: (...providers: any[]) => SyncOrPromise<this>;
    checkProviderNetwork?: () => SyncOrPromise<{
        result: boolean;
        actualNetworkId: string | number;
        expectedNetworkId: string | number;
        expectedNetworkLabel: string;
    }>;

    
    signer?: any;
    withSigner?: (...signers: any[]) => SyncOrPromise<this>;
    checkSignerNetwork?: () => SyncOrPromise<{
        result: boolean;
        actualNetworkId: string | number;
        expectedNetworkId: string | number;
        expectedNetworkLabel: string;
    }>;
    switchSignerNetwork?: () => SyncOrPromise<void>;

    
    assetDecimals: (asset: string) => SyncOrPromise<number>;

    
    transactionConfidence: (
        transaction: ChainTransaction,
    ) => SyncOrPromise<BigNumber>;

    
    getBalance(asset: string, address: string): SyncOrPromise<BigNumber>;

    
    validateAddress(address: string): boolean;

    
    validateTransaction(
        transaction: Partial<ChainTransaction> &
            ({ txid: string } | { txHash: string }),
    ): boolean;

    
    addressExplorerLink: (address: string) => string | undefined;

    addressToBytes: (address: string) => Uint8Array;
    addressFromBytes: (bytes: Uint8Array) => string;
    txHashToBytes: (txHash: string) => Uint8Array;
    txHashFromBytes: (bytes: Uint8Array) => string;

    
    transactionExplorerLink: (
        transaction: Partial<ChainTransaction> &
            ({ txid: string } | { txHash: string }),
    ) => string | undefined;

    
    
    
    
    

    populateChainTransaction: (
        partialTx: Partial<ChainTransaction> &
            ({ txid: string } | { txHash: string }),
    ) => ChainTransaction;
}

export interface DepositChain<
    FromPayload extends { chain: string; txConfig?: any } = any,
    ToPayload extends { chain: string; txConfig?: any } = any,
> extends ChainCommon {
    
    isLockAsset: (asset: string) => SyncOrPromise<boolean>;

    
    isDepositAsset: (asset: string) => SyncOrPromise<boolean>;

    
    createGatewayAddress: (
        asset: string,
        fromPayload: FromPayload,
        shardPublicKey: Uint8Array,
        gHash: Uint8Array,
    ) => SyncOrPromise<string>;

    
    watchForDeposits?: (
        asset: string,
        fromPayload: FromPayload,
        address: string,
        onInput: (input: InputChainTransaction) => void,
        removeInput: (input: InputChainTransaction) => void,
        listenerCancelled: () => boolean,
    ) => Promise<void>;

    
    getOutputPayload: (
        asset: string,
        inputType: InputType,
        outputType: OutputType,
        toPayload: ToPayload,
    ) => SyncOrPromise<
        | {
              to: string;
              toBytes: Uint8Array;
              payload: Uint8Array;
          }
        | undefined
    >;
}

export const isDepositChain = (chain: any): chain is DepositChain =>
    (chain as DepositChain).createGatewayAddress !== undefined;

export interface ContractChain<
    FromContractCall extends { chain: string; txConfig?: any } = any,
    ToContractCall extends { chain: string; txConfig?: any } = FromContractCall,
> extends ChainCommon {
    
    isLockAsset: (asset: string) => SyncOrPromise<boolean>;

    
    isMintAsset: (asset: string) => SyncOrPromise<boolean>;

    
    getMintAsset: (asset: string) => SyncOrPromise<string>;
    getMintGateway: (asset: string) => SyncOrPromise<string>;
    getLockAsset: (asset: string) => SyncOrPromise<string>;
    getLockGateway: (asset: string) => SyncOrPromise<string>;

    

    getInSetup?: (
        asset: string,
        inputType: InputType,
        outputType: OutputType,
        contractCall: FromContractCall,
        getParams: () => {
            toChain: string;
            toPayload:
                | {
                      to: string;
                      toBytes: Uint8Array;
                      payload: Uint8Array;
                  }
                | undefined;
            gatewayAddress?: string;
        },
    ) => SyncOrPromise<{
        [key: string]: TxSubmitter | TxWaiter;
    }>;

    getOutSetup?: (
        asset: string,
        inputType: InputType,
        outputType: OutputType,
        contractCall: ToContractCall,
        getParams: () => {
            pHash: Uint8Array;
            nHash: Uint8Array;
            amount?: BigNumber;
            sigHash?: Uint8Array;
            signature?: Uint8Array;
        },
    ) => SyncOrPromise<{
        [key: string]: TxSubmitter | TxWaiter;
    }>;

    

    
    getInputTx: (
        inputType: InputType,
        outputType: OutputType,
        asset: string,
        contractCall: FromContractCall,
        getParams: () => {
            toChain: string;
            toPayload:
                | {
                      to: string;
                      toBytes: Uint8Array;
                      payload: Uint8Array;
                  }
                | undefined;
            gatewayAddress?: string;
        },
        confirmationTarget: number,
        onInput: (input: InputChainTransaction) => void,
        removeInput: (input: InputChainTransaction) => void,
    ) => SyncOrPromise<TxSubmitter | TxWaiter>;

    
    getOutputTx: (
        inputType: InputType,
        outputType: OutputType,
        asset: string,
        contractCall: ToContractCall,
        params: () => {
            sHash: Uint8Array;
            pHash: Uint8Array;
            nHash: Uint8Array;

            
            
            amount?: BigNumber;
            sigHash?: Uint8Array;
            signature?: Uint8Array;
        },
        confirmationTarget: number,
    ) => SyncOrPromise<TxSubmitter | TxWaiter>;

    getOutputPayload: (
        asset: string,
        inputType: InputType,
        outputType: OutputType,
        contractCall: ToContractCall,
    ) => SyncOrPromise<
        | {
              to: string;
              toBytes: Uint8Array;
              payload: Uint8Array;
          }
        | undefined
    >;
}

export const isContractChain = (chain: any): chain is ContractChain =>
    (chain as ContractChain).getInputTx !== undefined &&
    
    (chain as ContractChain).getOutputTx !== undefined;


export type Chain<
    FromPayload extends { chain: string; txConfig?: any } = any,
    ToPayload extends { chain: string; txConfig?: any } = FromPayload,
> =
    | DepositChain<FromPayload, ToPayload>
    | ContractChain<FromPayload, ToPayload>;
