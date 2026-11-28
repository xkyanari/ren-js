import { extractError } from "./internal/extractError";


export enum RenJSError {
    
    UNKNOWN_ERROR = "RENJS:UNKNOWN_ERROR",
    NOT_IMPLEMENTED = "RENJS:NOT_IMPLEMENTED",
    PARAMETER_ERROR = "RENJS:PARAMETER_ERROR",
    INTERNAL_ERROR = "RENJS:INTERNAL_ERROR",
    NETWORK_ERROR = "RENJS:NETWORK_ERROR",
    SIGNER_ERROR = "RENJS:SIGNER_ERROR",

    TRANSACTION_NOT_FOUND = "RENJS:TRANSACTION_NOT_FOUND",

    
    
    RENVM_TRANSACTION_REVERTED = "RENJS:RENVM_TRANSACTION_REVERTED",

    
    
    CHAIN_TRANSACTION_REVERTED = "RENJS:CHAIN_TRANSACTION_REVERTED",

    
    GATEWAY_SUBMISSION_FAILED = "RENJS:GATEWAY_SUBMISSION_FAILED",

    INCORRECT_PROVIDER_NETWORK = "RENJS:INCORRECT_PROVIDER_NETWORK",
    INCORRECT_SIGNER_NETWORK = "RENJS:INCORRECT_SIGNER_NETWORK",
}


export class ErrorWithCode extends Error {
    public code: string;

    
    public static isErrorWithCode = (error: unknown): error is ErrorWithCode =>
        
        error instanceof Error && typeof (error as any).code === "string";

    
    public static updateError = (
        
        error: any,
        code: string,
        errorPrefix?: string,
    ): ErrorWithCode => {
        
        
        if (typeof code !== "string" || code.slice(0, 6) !== "RENJS:") {
            code = RenJSError.INTERNAL_ERROR;
        }
        if (error instanceof Error) {
            (error as unknown as ErrorWithCode).code = code;
            if (errorPrefix) {
                error.message = `${errorPrefix}: ${extractError(error)}`;
            }
            return error as ErrorWithCode;
        } else {
            const message = extractError(error);
            return new ErrorWithCode(
                errorPrefix && message
                    ? `${errorPrefix}: ${message}}`
                    : errorPrefix || message,
                code,
            );
        }
    };

    
    public constructor(message: unknown, code: string, prefix?: string) {
        super(
            prefix
                ? `${prefix}: ${extractError(message)}`
                : extractError(message),
        );
        this.code = code;
    }
}
