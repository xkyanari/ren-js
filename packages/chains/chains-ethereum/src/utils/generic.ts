import { JsonFragmentType, ParamType } from "@ethersproject/abi";
import { Provider } from "@ethersproject/providers";
import {
    ChainTransaction,
    InputChainTransaction,
    InputType,
    RenNetwork,
    utils,
} from "@renproject/utils";
import BigNumber from "bignumber.js";
import { ethers, Wallet } from "ethers";
import { defaultAbiCoder } from "ethers/lib/utils";

import {
    findABIMethod,
    getEventTopic,
    getLockGatewayInstance,
    getMintGatewayInstance,
    LockGatewayABI,
    MintGatewayABI,
} from "../contracts";
import { TypedEvent } from "../contracts/typechain/common";
import { LogLockToChainEvent } from "../contracts/typechain/LockGatewayV3";
import {
    LogBurnEvent,
    LogBurnToChainEvent,
    LogMintEvent,
} from "../contracts/typechain/MintGatewayV3";
import { LogTransferredEvent } from "../contracts/typechain/TransferWithLog";
import { AbiItem } from "./abi";
import { getLockGateway, getMintGateway } from "./gatewayRegistry";
import {
    EthProvider,
    EthSigner,
    EVMNetworkConfig,
    EVMNetworkInput,
} from "./types";


export const txHashToBytes = (txHash: string): Uint8Array => {
    return utils.fromHex(txHash);
};


export const txHashFromBytes = (bytes: Uint8Array): string => {
    return utils.Ox(bytes);
};


export const txHashToChainTransaction = (
    chain: string,
    txHash: string,
    explorerLink: string,
): ChainTransaction => {
    const txHashBytes = utils.fromHex(txHash);
    return {
        chain,
        txHash: txHash === "" ? txHash : utils.Ox(txHashBytes),
        txid: utils.toURLBase64(txHashBytes),
        txindex: "0",
        explorerLink,
    };
};

export const mapBurnLogToInputChainTransaction = (
    chain: string,
    asset: string,
    event: LogBurnEvent,
    explorerLink: string,
): InputChainTransaction => {
    const [to, amount, burnNonce] = event.args;
    return {
        ...txHashToChainTransaction(chain, event.transactionHash, explorerLink),
        asset,
        amount: amount.toString(),
        toRecipient: utils.toUTF8String(utils.fromHex(to)),
        nonce: utils.toURLBase64(utils.toNBytes(burnNonce.toString(), 32)),
    };
};

export const mapBurnToChainLogToInputChainTransaction = (
    chain: string,
    asset: string,
    event: LogBurnToChainEvent,
    explorerLink: string,
): InputChainTransaction => {
    const [
        recipientAddress,
        recipientChain,
        recipientPayload,
        amount,
        burnNonce,
    ] = event.args;
    return {
        ...txHashToChainTransaction(chain, event.transactionHash, explorerLink),
        asset,
        amount: amount.toString(),
        toRecipient: recipientAddress,
        toChain: recipientChain,
        toPayload: utils.toURLBase64(utils.fromHex(recipientPayload)),
        nonce: utils.toURLBase64(utils.toNBytes(burnNonce.toString(), 32)),
    };
};

export const mapLockLogToInputChainTransaction = (
    chain: string,
    asset: string,
    event: LogLockToChainEvent,
    explorerLink: string,
): InputChainTransaction => {
    const [
        recipientAddress,
        recipientChain,
        recipientPayload,
        amount,
        lockNonce,
    ] = event.args;
    const nonceBytes = utils.toNBytes(new BigNumber(lockNonce.toString()), 32);
    if (nonceBytes.length !== 32) {
        throw new Error("Invalid nonce length");
    }
    return {
        ...txHashToChainTransaction(chain, event.transactionHash, explorerLink),
        asset,
        amount: amount.toString(),
        toRecipient: recipientAddress,
        toChain: recipientChain,
        toPayload: utils.toURLBase64(utils.fromHex(recipientPayload)),
        nonce: utils.toURLBase64(nonceBytes),
    };
};

export const mapTransferLogToInputChainTransaction = (
    chain: string,
    asset: string,
    event: LogTransferredEvent,
    explorerLink: string,
): InputChainTransaction => {
    const [_from, _to, amount] = event.args;
    return {
        ...txHashToChainTransaction(chain, event.transactionHash, explorerLink),
        asset,
        amount: amount.toString(),
    };
};


export const findInputByNonce = async (
    chain: string,
    inputType: InputType,
    network: EVMNetworkConfig,
    provider: Provider,
    asset: string,
    nonce: Uint8Array,
    transactionExplorerLink: (
        params: Partial<ChainTransaction> &
            ({ txid: string } | { txHash: string }),
    ) => string | undefined,
    blockLimit?: number,
): Promise<InputChainTransaction | undefined> => {
    if (inputType === InputType.Burn) {
        const gatewayAddress = await getMintGateway(network, provider, asset);

        const logBurnABI = findABIMethod(MintGatewayABI, "LogBurn");
        const burnLogs = await getPastLogs<LogBurnEvent>(
            provider,
            gatewayAddress,
            logBurnABI,
            [utils.Ox(nonce)],
            blockLimit,
        );

        if (burnLogs.length) {
            return mapBurnLogToInputChainTransaction(
                chain,
                asset,
                burnLogs[0].event,
                transactionExplorerLink({
                    txHash: burnLogs[0].log.transactionHash,
                }) || "",
            );
        }

        const logBurnToChainABI = findABIMethod(
            MintGatewayABI,
            "LogBurnToChain",
        );
        const burnToChainLogs = await getPastLogs<LogBurnToChainEvent>(
            provider,
            gatewayAddress,
            logBurnToChainABI,
            [utils.Ox(nonce)],
            blockLimit,
        );

        if (burnToChainLogs.length) {
            return mapBurnToChainLogToInputChainTransaction(
                chain,
                asset,
                burnToChainLogs[0].event,
                transactionExplorerLink({
                    txHash: burnToChainLogs[0].log.transactionHash,
                }) || "",
            );
        }
    } else {
        const gatewayAddress = await getLockGateway(network, provider, asset);

        const logLockABI = findABIMethod(LockGatewayABI, "LogLockToChain");
        const logLockLogs = await getPastLogs<LogLockToChainEvent>(
            provider,
            gatewayAddress,
            logLockABI,
            [utils.Ox(nonce)],
            blockLimit,
        );

        if (logLockLogs.length) {
            return mapLockLogToInputChainTransaction(
                chain,
                asset,
                logLockLogs[0].event,
                transactionExplorerLink({
                    txHash: logLockLogs[0].log.transactionHash,
                }) || "",
            );
        }
    }

    return undefined;
};

export const findMintBySigHash = async (
    network: EVMNetworkConfig,
    provider: Provider,
    asset: string,
    nHash: Uint8Array,
    sigHash: Uint8Array | undefined,
    blockLimit?: number,
): Promise<string | undefined> => {
    const gatewayAddress = await getMintGateway(network, provider, asset);
    const gatewayInstance = getMintGatewayInstance(provider, gatewayAddress);
    const logMintABI = findABIMethod(MintGatewayABI, "LogMint");

    
    
    try {
        const mintEvents = await getPastLogs<LogMintEvent>(
            provider,
            gatewayAddress,
            logMintABI,
            [null, null, utils.Ox(nHash)],
            blockLimit,
        );
        if (mintEvents.length) {
            if (mintEvents.length > 1) {
                console.warn(`Found more than one mint log.`);
            }
            return mintEvents[0].log.transactionHash;
        }
    } catch (error) {
        
        
        if (!sigHash) {
            throw error;
        } else {
            console.error(error);
        }
    }

    if (sigHash) {
        
        
        
        const status = await gatewayInstance.status(utils.Ox(sigHash));
        if (status) {
            return "";
        }
    }

    return undefined;
};

export const findReleaseBySigHash = async (
    network: EVMNetworkConfig,
    provider: Provider,
    asset: string,
    nHash: Uint8Array,
    sigHash: Uint8Array | undefined,
    blockLimit?: number,
): Promise<string | undefined> => {
    const gatewayAddress = await getLockGateway(network, provider, asset);
    const gatewayInstance = getLockGatewayInstance(provider, gatewayAddress);
    const logLockABI = findABIMethod(LockGatewayABI, "LogRelease");

    
    
    try {
        const newReleaseEvents = await getPastLogs<LogBurnEvent>(
            provider,
            gatewayAddress,
            logLockABI,
            [null, null, utils.Ox(nHash)],
            blockLimit,
        );

        if (newReleaseEvents.length) {
            if (newReleaseEvents.length > 1) {
                console.warn(`Found more than one release log.`);
            }
            return newReleaseEvents[0].log.transactionHash;
        }
    } catch (error) {
        
        
        if (!sigHash) {
            throw error;
        } else {
            console.error(error);
        }
    }

    if (sigHash) {
        
        
        
        const status = await gatewayInstance.status(utils.Ox(sigHash));
        if (status) {
            return "";
        }
    }

    return undefined;
};

export const filterLogs = <T extends TypedEvent>(
    logs: ethers.providers.Log[],
    eventABI: AbiItem,
): Array<{ event: T; log: ethers.providers.Log }> => {
    if (!logs) {
        throw Error("No events found in transaction");
    }

    const logTopic = utils.Ox(getEventTopic(eventABI));

    const logDecoder = new ethers.utils.Interface([eventABI]);

    return logs
        .filter((log) => log.topics[0] === logTopic)
        .map((log) => ({
            event: {
                ...logDecoder.parseLog(log),
                
                transactionHash: log.transactionHash,
            } as unknown as T,
            log,
        }));
};


export const getPastLogs = async <T extends TypedEvent>(
    provider: Provider,
    contractAddress: string,
    eventABI: AbiItem,
    filter: Array<string | null>,
    blockLimit?: number,
): Promise<Array<{ event: T; log: ethers.providers.Log }>> => {
    let fromBlock = 1;
    let toBlock: string | number = "latest";
    if (blockLimit) {
        toBlock = new BigNumber(
            (await provider.getBlockNumber()).toString(),
        ).toNumber();
        fromBlock = toBlock - blockLimit + 1;
    }

    const events = await provider.getLogs({
        address: contractAddress,
        fromBlock: fromBlock,
        toBlock: toBlock,
        topics: [utils.Ox(getEventTopic(eventABI)), ...filter],
    });

    return filterLogs<T>(events, eventABI);
};
























































































export const validateAddress = (address: string): boolean => {
    if (/^.+\.eth$/.exec(address)) {
        return true;
    }
    try {
        ethers.utils.getAddress(address);
        return true;
    } catch (_error) {
        return false;
    }
};

export const validateTransaction = (
    transaction: Partial<ChainTransaction> &
        ({ txid: string } | { txHash: string }),
): boolean => {
    return (
        (utils.isDefined(transaction.txid) ||
            utils.isDefined(transaction.txHash)) &&
        (transaction.txHash
            ? utils.isHex(transaction.txHash, {
                  length: 32,
                  prefix: true,
              })
            : true) &&
        (transaction.txid
            ? utils.isURLBase64(transaction.txid, {
                  length: 32,
              })
            : true) &&
        (transaction.txindex
            ? !new BigNumber(transaction.txindex).isNaN()
            : true) &&
        (transaction.txHash && transaction.txid
            ? utils.toURLBase64(txHashToBytes(transaction.txHash)) ===
              transaction.txid
            : true) &&
        (transaction.txindex === undefined || transaction.txindex === "0")
    );
};

const tupleRegEx = /^tuple\((.*)\)$/;
export const rawEncode = (
    types: Array<string | JsonFragmentType>,
    parameters: unknown[],
): Uint8Array => {
    return utils.fromHex(
        defaultAbiCoder.encode(
            types.map((type) => {
                
                if (typeof type === "object" && !type.components) {
                    const match = tupleRegEx.exec(type.type || "");
                    if (match) {
                        type = {
                            ...type,
                            components: match[1].split(",").map((value) => ({
                                type: value,
                            })),
                        };
                    }
                }
                return ParamType.from(type);
            }),
            parameters,
        ),
    );
};

export const isEVMNetworkConfig = (
    renNetwork: EVMNetworkInput,
): renNetwork is EVMNetworkConfig =>
    !!(renNetwork as EVMNetworkConfig).addresses;

export const resolveEVMNetworkConfig = (
    configMap: {
        [network in RenNetwork]?: EVMNetworkConfig;
    },
    renNetwork: EVMNetworkInput,
): EVMNetworkConfig => {
    if (!renNetwork) {
        const defaultNetwork =
            configMap[RenNetwork.Mainnet] || configMap[RenNetwork.Testnet];
        if (!defaultNetwork) {
            throw new Error(`Must provide network.`);
        }
        return defaultNetwork;
    }

    let networkConfig: EVMNetworkConfig | undefined;
    if (renNetwork && isEVMNetworkConfig(renNetwork)) {
        networkConfig = renNetwork;
    } else {
        networkConfig = configMap[renNetwork];
    }

    if (!networkConfig) {
        throw new Error(
            `Unsupported network '${String(
                renNetwork
                    ? typeof renNetwork === "string"
                        ? renNetwork
                        : renNetwork.selector
                    : renNetwork,
            )}'. Valid options are 'mainnet', 'testnet' or an EVMNetworkConfig object.`,
        );
    }

    return networkConfig;
};


export const resolveRpcEndpoints = (
    urls: string[],
    variables?: {
        INFURA_API_KEY?: string;
        ALCHEMY_API_KEY?: string;
    } & { [variableKey: string]: string | undefined },
    protocol: RegExp | string = "https",
): string[] =>
    [
        ...urls.filter((url) => url.includes("${")),
        ...urls.filter((url) => !url.includes("${")),
    ]
        
        
        .map((url) =>
            Object.keys(variables || {}).reduce(
                (urlAcc, variableKey) =>
                    urlAcc.replace(
                        `\${${variableKey}}`,
                        (variables || {})[variableKey]
                            ? String((variables || {})[variableKey])
                            : `\${${variableKey}}`,
                    ),
                url,
            ),
        )
        
        
        .filter(
            (url) =>
                url.match(/^[^(${)]*$/) &&
                url.match(
                    typeof protocol === "string" ? "^" + protocol : protocol,
                ),
        );


export const checkProviderNetwork = async (
    provider: Provider,
    network: EVMNetworkConfig,
): Promise<{
    result: boolean;
    actualNetworkId: number;

    expectedNetworkId: number;
    expectedNetworkLabel: string;
}> => {
    const expectedNetworkId = new BigNumber(network.config.chainId).toNumber();

    const actualNetworkId = provider
        ? (await provider.getNetwork()).chainId
        : expectedNetworkId;

    return {
        result: actualNetworkId === expectedNetworkId,
        actualNetworkId,
        expectedNetworkId,
        expectedNetworkLabel: network.config.chainName,
    };
};


export const getEVMProvider = (
    networkConfig: EVMNetworkConfig,
    key:
        | { privateKey: string | Uint8Array }
        | {
              mnemonic: string;
              index?: number;
              privateKey?: undefined;
          },
    variables?: {
        INFURA_API_KEY?: string;
        ALCHEMY_API_KEY?: string;
    } & { [variableKey: string]: string | undefined },
): {
    provider: EthProvider;
    signer: EthSigner;
} => {
    const urls = resolveRpcEndpoints(networkConfig.config.rpcUrls, variables);
    const provider = new ethers.providers.JsonRpcProvider(urls[0]);

    const signer =
        key.privateKey !== undefined
            ? new Wallet(key.privateKey)
            : Wallet.fromMnemonic(
                  key.mnemonic,
                  `m/44'/60'/0'/0/${String(key.index || 0)}`,
              ).connect(provider);

    return {
        provider,
        signer,
    };
};
