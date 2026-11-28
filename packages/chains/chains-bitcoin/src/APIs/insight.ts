
import { utils } from "@renproject/utils";
import BigNumber from "bignumber.js";

import { BitcoinAPI, fixUTXO, fixValue, sortUTXOs, UTXO } from "./API";

export class Insight implements BitcoinAPI {
    public url: string;

    public constructor(url: string) {
        this.url = url.replace(/\/$/, "");
    }

    public fetchHeight = async (): Promise<string> => {
        return (
            await utils.GET<{ height: number }>(`${this.url}/sync`)
        ).height.toString();
    };

    public fetchUTXOs = async (
        address: string,
        confirmations: number = 0,
    ): Promise<UTXO[]> => {
        const url = `${this.url}/addr/${address}/utxo`;
        const response = await utils.GET<FetchUTXOResult>(
            url,
            
            
            
            
            
            
        );

        const data: FetchUTXOResult =
            typeof response === "string" ? JSON.parse(response) : response;

        const height = new BigNumber(await this.fetchHeight());

        return (
            await Promise.all(
                data
                    .filter(
                        (utxo) =>
                            confirmations === 0 ||
                            utxo.confirmations >= confirmations,
                    )
                    .map((utxo) => ({
                        txid: utxo.txid,
                        txindex: utxo.vout.toString(),
                        amount: utils.isDefined(utxo.satoshis)
                            ? utxo.satoshis.toString()
                            : utils.isDefined(utxo.amount)
                            ? fixValue(utxo.amount, 8).toFixed()
                            : undefined,
                        height:
                            utxo.confirmations && utxo.confirmations > 0
                                ? height
                                      .minus(utxo.confirmations)
                                      .plus(1)
                                      .toFixed()
                                : null,
                    }))
                    
                    
                    
                    .map((utxo) =>
                        utils.isDefined(utxo.amount)
                            ? (utxo as UTXO)
                            : this.fetchUTXO(utxo.txid, utxo.txindex),
                    ),
            )
        ).sort(sortUTXOs);
    };

    public fetchTXs = async (address: string): Promise<UTXO[]> => {
        const url = `${this.url}/txs/?address=${address}`;
        const response = await utils.GET<FetchTXsResult>(
            url,
            
            
            
            
            
            
        );

        const data: FetchTXsResult =
            typeof response === "string" ? JSON.parse(response) : response;

        const received: UTXO[] = [];

        for (const tx of data.txs) {
            for (let i = 0; i < tx.vout.length; i++) {
                const vout = tx.vout[i];
                if (vout.scriptPubKey.addresses.indexOf(address) >= 0) {
                    received.push({
                        txid: tx.txid,
                        txindex: i.toString(),
                        amount: fixValue(parseFloat(vout.value), 8).toFixed(),
                        height:
                            tx.blockheight && tx.blockheight > 0
                                ? tx.blockheight.toString()
                                : null,
                    });
                }
            }
        }

        return received.sort(sortUTXOs);
    };

    public fetchUTXO = async (txid: string, txindex: string): Promise<UTXO> => {
        const url = `${this.url}/tx/${txid}`;
        const tx = await utils.GET<TxResponse>(url);
        return fixUTXO(
            {
                txid,
                amount: tx.vout[parseInt(txindex, 10)].value.toString(),
                txindex,
                height:
                    tx.blockheight && tx.blockheight > 0
                        ? tx.blockheight.toString()
                        : null,
            },
            8,
        );
    };

    public broadcastTransaction = async (txHex: string): Promise<string> => {
        const url = `${this.url}/tx/send`;
        const response = await utils.POST<{
            error: string | null;
            id: null;
            txid: string;
        }>(url, { rawtx: txHex });
        if (response.error) {
            throw new Error(response.error);
        }
        return response.txid;
    };
}

export interface ScriptSig {
    hex: string;
    asm: string;
}

export interface Vin {
    txid: string;
    vout: number;
    sequence: number;
    n: number;
    scriptSig: ScriptSig;
    addr: string;
    valueSat: number;
    value: number;
    doubleSpentTxID?: unknown;
}

export interface ScriptPubKey {
    hex: string; 
    asm: string; 
    addresses: string[]; 
    type: string; 
}

export interface Vout {
    value: string; 
    n: number; 
    scriptPubKey: ScriptPubKey;
    spentTxId: string; 
    spentIndex: number; 
    spentHeight: number; 
}

export interface TxResponse {
    txid: string; 
    version: number; 
    locktime: number; 
    vin: Vin[];
    vout: Vout[];
    vjoinsplit: unknown[]; 
    blockhash: string; 
    blockheight: number; 
    confirmations: number; 
    time: number; 
    blocktime: number; 
    valueOut: number; 
    size: number; 
    valueIn: number; 
    fees: number; 
    fOverwintered: boolean; 
    nVersionGroupId: number; 
    nExpiryHeight: number; 
    valueBalance: number; 
    spendDescs: unknown[]; 
    outputDescs: unknown[]; 
}

export interface FetchTXsResult {
    pagesTotal: number;
    txs: TxResponse[];
}

type FetchUTXOResult = ReadonlyArray<{
    address: string;
    txid: string;
    vout: number;
    scriptPubKey: string;
    amount: number;
    satoshis: number;
    confirmations: number;
    ts: number;
}>;
