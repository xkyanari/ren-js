export type UrlBase64String = string;
export type HexString = string;

export enum TxStatus {
    
    
    TxStatusNil = "nil",
    
    
    TxStatusConfirming = "confirming",
    
    
    TxStatusPending = "pending",
    
    
    TxStatusExecuting = "executing",
    
    
    TxStatusReverted = "reverted",
    
    
    TxStatusDone = "done",
}

export const TxStatusIndex = {
    [TxStatus.TxStatusNil]: 0,
    [TxStatus.TxStatusConfirming]: 1,
    [TxStatus.TxStatusPending]: 2,
    [TxStatus.TxStatusExecuting]: 3,
    [TxStatus.TxStatusReverted]: 4,
    [TxStatus.TxStatusDone]: 5,
};
