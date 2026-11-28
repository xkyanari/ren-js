import { Provider } from "@ethersproject/providers";
import {
    ExternalProvider,
    JsonRpcFetchFunc,
} from "@ethersproject/providers/lib/web3-provider";
import { Logger, RenNetwork } from "@renproject/utils";
import { ethers } from "ethers";

export interface EVMExplorer {
    url: string;
    address: (address: string) => string;
    transaction: (txid: string) => string;
}


export const StandardEVMExplorer = (baseUrl: string): EVMExplorer => ({
    url: baseUrl,

    address: (address: string) =>
        `${baseUrl.replace(/\/$/, "")}/address/${address}`,

    transaction: (txHash: string) =>
        `${baseUrl.replace(/\/$/, "")}/tx/${txHash || ""}`,
});


export interface EIP3085Config {
    
    chainId: string;

    
    blockExplorerUrls: string[] | null;

    
    chainName: string;

    
    iconUrls?: string[];

    
    nativeCurrency: {
        name: string;
        symbol: string;
        decimals: number;
    };

    
    rpcUrls: string[];
}

export interface EVMNetworkConfig {
    selector: string;
    isTestnet?: boolean;
    logRequestLimit?: number;

    addresses: {
        GatewayRegistry: string;
        BasicBridge: string;
    };

    
    nativeAsset: {
        name: string;
        symbol: string;
        decimals: number;
    };
    averageConfirmationTime: number;

    config: EIP3085Config;
}

export type EVMNetworkInput = RenNetwork | `${RenNetwork}` | EVMNetworkConfig;
export type EvmNetworkInput = EVMNetworkInput;

export type EthProvider =
    | string
    | {
          
          sendAsync?: (request: any, callback: any) => any;
          
          send?: (request: any, callback: any) => any;
          request?: (request: {
              method: string;
              
              params?: any[];
              
          }) => Promise<any>;
      }
    | ExternalProvider
    | JsonRpcFetchFunc
    | Provider;

export type EthSigner = ethers.Signer;

export interface EthereumClassConfig {
    logger?: Logger;
}
