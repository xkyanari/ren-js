import { utils } from "@renproject/utils";
import BigNumber from "bignumber.js";

import { BitcoinAPI, fixUTXO, fixUTXOs, sortUTXOs, UTXO } from "./API";

export enum SoChainNetwork {
    BTC = "BTC",
    LTC = "LTC",
    ZEC = "ZEC",
    DOGE = "DOGE",
    DASH = "DASH",
    BTCTEST = "BTCTEST",
    LTCTEST = "LTCTEST",
    ZECTEST = "ZECTEST",
    DOGETEST = "DOGETEST",
    DASHTEST = "DASHTEST",
}

export class SoChain implements BitcoinAPI {
    public network: string;

    public constructor(network: SoChainNetwork | string = SoChainNetwork.BTC) {
        this.network = network;
    }

    public fetchHeight = async (): Promise<string> => {
        return (
            await utils.GET<{ data: { blocks: number } }>(
                `https://sochain.com/api/v2/get_info/${this.network}`,
            )
        ).data.blocks.toString();
    };

    public fetchUTXO = async (txid: string, txindex: string): Promise<UTXO> => {
        const url = `https://sochain.com/api/v2/get_tx/${this.network}/${txid}`;
        const response = await utils.GET<{
            readonly data: SoChainTX;
        }>(url);

        const tx = response.data;

        const height = new BigNumber(await this.fetchHeight());

        return fixUTXO(
            {
                txid: tx.txid,
                amount: tx.outputs[parseInt(txindex, 10)].value.toString(),
                txindex: txindex,
                height:
                    tx.confirmations && tx.confirmations > 0
                        ? height.minus(tx.confirmations).plus(1).toFixed()
                        : null,
            },
            8,
        );
    };

    public fetchUTXOs = async (address: string): Promise<UTXO[]> => {
        const url = `https://sochain.com/api/v2/get_tx_unspent/${
            this.network
        }/${address}/${0}`;
        const response = await utils.GET<{
            data: { txs: SoChainUTXO[] };
        }>(url);

        const height = new BigNumber(await this.fetchHeight());

        return fixUTXOs(
            response.data.txs.map((utxo) => ({
                txid: utxo.txid,
                txindex: utxo.output_no.toString(),
                amount: utxo.value.toString(),
                height:
                    utxo.confirmations && utxo.confirmations > 0
                        ? height.minus(utxo.confirmations).plus(1).toFixed()
                        : null,
            })),
            8,
        ).sort(sortUTXOs);
    };

    public fetchTXs = async (address: string): Promise<UTXO[]> => {
        const url = `https://sochain.com/api/v2/get_tx_received/${
            this.network
        }/${address}/${0}`;
        const response = await utils.GET<{
            readonly data: { readonly txs: readonly SoChainUTXO[] };
        }>(url);

        const height = new BigNumber(await this.fetchHeight());

        return fixUTXOs(
            response.data.txs.map((utxo) => ({
                txid: utxo.txid,
                amount: utxo.value.toString(),
                
                txindex: utxo.output_no.toString(),
                height:
                    utxo.confirmations && utxo.confirmations > 0
                        ? height.minus(utxo.confirmations).plus(1).toFixed()
                        : null,
            })),
            8,
        ).sort(sortUTXOs);
    };

    public broadcastTransaction = async (txHex: string): Promise<string> => {
        const response = await utils.POST<{
            status: "success";
            data: {
                network: string;
                txid: string; 
            };
        }>(`https://sochain.com/api/v2/send_tx/${this.network}`, {
            tx_hex: txHex,
        });
        return response.data.txid;
    };
}

export interface SoChainUTXO {
    txid: string; 
    value: number; 
    script_asm: string;
    script_hex: string; 
    output_no: number;
    confirmations: number;
    time: number;
}

export interface SoChainTX {
    network: string; 
    txid: string; 
    blockhash: string | null;
    confirmations: number; 
    time: number; 
    inputs: Array<{
        input_no: number; 
        value: string; 
        address: string; 
        type: "pubkeyhash";
        script: string; 
        witness: null;
        from_output: {
            txid: string; 
            output_no: number; 
        };
    }>;
    outputs: Array<{
        output_no: 0;
        value: string; 
        address: string; 
        type: "pubkeyhash";
        script: string; 
    }>;
    tx_hex: string;
    size: number;
    version: 1;
    locktime: 0;
}
