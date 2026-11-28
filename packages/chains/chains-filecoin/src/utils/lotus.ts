import FilecoinClient from "@glif/filecoin-rpc-client";

import { FilTransaction } from "./deposit";

export const getHeight = async (client: FilecoinClient): Promise<number> => {
    const chainHead = await client.request("ChainHead");
    return chainHead.Height;
};

export const fetchDeposits = async (
    client: FilecoinClient,
    address: string,
    
    addressPrefix: string,
    fromHeight: number,
    latestHeight: number,
): Promise<FilTransaction[]> => {
    const latestTXs: Array<{ "/": string }> = await client.request(
        "StateListMessages",
        {
            Version: 0,
            To: address,
            From: null,
            Nonce: 0,
            Value: "0",
            GasPrice: "0",
            GasLimit: 0,
            Method: 0,
            Params: undefined,
        },
        [],
        fromHeight,
    );

    return await Promise.all(
        (latestTXs || []).map(async (cid) =>
            fetchMessage(client, cid["/"], addressPrefix, latestHeight),
        ),
    );
};

export const fetchMessage = async (
    client: FilecoinClient,
    cid: string,
    addressPrefix: string,
    height?: number,
): Promise<FilTransaction> => {
    const [details, receipt, { Height: chainHeight }]: [
        ChainMessage,
        StateMsg | undefined,
        { Height: number },
    ] = await Promise.all([
        client.request("ChainGetMessage", { "/": cid }),
        client.request("StateSearchMsg", { "/": cid }).catch(() => undefined),
        height ? { Height: height } : client.request("ChainHead"),
    ]);

    
    details.To = details.To.replace(/^f/, addressPrefix);
    details.From = details.From.replace(/^f/, addressPrefix);

    const tx: FilTransaction = {
        cid,
        amount: details.Value,
        params: details.Params || "",
        nonce: details.Nonce,
        confirmations: receipt ? chainHeight - receipt.Height : 0,
    };

    return tx;
};

export interface ChainMessage {
    Version: number; 
    To: string; 
    From: string; 
    Nonce: number; 
    Value: string; 
    GasLimit: number; 
    GasFeeCap: string; 
    GasPremium: string; 
    Method: number; 
    Params: string | null; 
    CID: {
        "/": string; 
    };
}

export interface StateMsg {
    Message: {
        "/": string; 
    };
    Receipt: {
        ExitCode: number; 
        Return: null; 
        GasUsed: number; 
    };
    ReturnDec: null; 
    TipSet: [
        {
            "/": string; 
        },
    ];
    Height: number; 
}
