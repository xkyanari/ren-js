
export enum LogLevel {
    Trace = 0,
    Debug = 1,
    Log = LogLevel.Debug,
    Info = 2,
    Warn = 3,
    Error = 4,
    Silent = 5,
}


export interface Logger {
    error(message?: unknown, ...optionalParams: unknown[]): void;
    warn(message?: unknown, ...optionalParams: unknown[]): void;
    info(message?: unknown, ...optionalParams: unknown[]): void;
    debug(message?: unknown, ...optionalParams: unknown[]): void;

    
    getLevel?(): LogLevel | number;
}

const doNothing = (): void => {};


export const defaultLogger: Logger = {
    debug: doNothing,
    
    info: console.info,
    warn: console.warn,
    error: console.error,
};
