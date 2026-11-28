import { utils } from "@renproject/utils";
import BigNumber from "bignumber.js";
import qs from "qs";

import { BitcoinAPI, sortUTXOs, UTXO } from "./API";

export enum BlockchainNetwork {
    Bitcoin = "btc",
    BitcoinCash = "bch",
    BitcoinTestnet = "btc-testnet",
    BitcoinCashTestnet = "bch-testnet",
}

interface BlockchainTransaction {
    txid: string; 
    size: number; 
    version: number; 
    locktime: number; 
    fee: number; 
    inputs: [
        {
            coinbase: boolean; 
            txid: string; 
            output: number; 
            sigscript: string; 
            sequence: number; 
            pkscript: null;
            value: null;
            address: null;
            witness: unknown[];
        },
    ];
    outputs: [
        {
            address: string; 
            pkscript: string; 
            value: number; 
            spent: boolean; 
            spender: null;
        },
        {
            address: null;
            pkscript: string; 
            value: number; 
            spent: boolean; 
            spender: null;
        },
    ];
    block: {
        height?: number; 
        position?: number; 
        mempool?: number;
    };
    deleted: boolean; 
    time: number; 
    rbf: boolean; 
    weight: number; 
}

export class Blockchain implements BitcoinAPI {
    public network: BlockchainNetwork;
    public url: string;

    public constructor(network: BlockchainNetwork) {
        this.network = network;
        this.url = `https://api.blockchain.info/haskoin-store/${network}`;
    }

    public fetchHeight = async (): Promise<string> => {
        const statsUrl = `${this.url}/block/best?notx=true`;
        const statsResponse = await utils.GET<{ height: number }>(statsUrl);
        return statsResponse.height.toString();
    };

    public fetchUTXO = async (txid: string, txindex: string): Promise<UTXO> => {
        const url = `${this.url}/transaction/${txid}`;

        const response = await utils.GET<BlockchainTransaction>(`${url}`);

        return {
            txid: txid,
            txindex: txindex.toString(),
            amount: response.outputs[txindex].value.toString(),
            height: response.block.height
                ? response.block.height.toString()
                : null,
        };
    };

    public fetchUTXOs = async (
        address: string,
        confirmations: number = 0,
        limit: number = 25,
        offset: number = 0,
    ): Promise<UTXO[]> =>
        this.fetchTXs(address, confirmations, limit, offset, true);

    public fetchTXs = async (
        address: string,
        _confirmations: number = 0,
        limit: number = 25,
        offset: number = 0,
        onlyUnspent: boolean = false,
    ): Promise<UTXO[]> => {
        const url = `${this.url}/address/${address}/transactions/full?limit=${limit}&offset=${offset}`;
        const response = await utils.GET<BlockchainTransaction[]>(url);

        let latestBlock: BigNumber | undefined;

        const received: UTXO[] = [];

        for (const tx of response) {
            latestBlock =
                latestBlock || new BigNumber(await this.fetchHeight());
            for (let i = 0; i < tx.outputs.length; i++) {
                const output = tx.outputs[i];
                if (
                    output.address === address &&
                    
                    (!onlyUnspent || output.spent === false)
                ) {
                    received.push({
                        txid: tx.txid,
                        amount: output.value.toString(),
                        txindex: i.toString(),
                        height: tx.block.height
                            ? tx.block.height.toString()
                            : null,
                    });
                }
            }
        }

        return (
            received
                
                
                
                
                .sort(sortUTXOs)
        );
    };

    public broadcastTransaction = async (txHex: string): Promise<string> => {
        if (this.network !== BlockchainNetwork.Bitcoin) {
            throw new Error(
                `Broadcasting ${this.network} transactions not supported by endpoint.`,
            );
        }
        const url = `https://blockchain.info/pushtx`;

        const response = await utils.POST<string | { error: string }>(
            url,
            qs.stringify({ tx: txHex }),
            
            {
                headers: {
                    "content-type": "application/x-www-form-urlencoded",
                },
            },
        );
        if (typeof response === "object" && response.error) {
            throw new Error(response.error);
        }

        
        return String(response);
    };
}
