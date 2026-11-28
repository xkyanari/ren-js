import { defaultLogger, Logger, LogLevel, utils } from "@renproject/utils";

export { LogLevel } from "@renproject/utils";

export interface RenJSConfig {
    
    logLevel?: LogLevel;
    logger?: Logger;

    
    networkDelay?: number;

    
    
}

export const defaultRenJSConfig = {
    logLevel: LogLevel.Debug,
    logger: defaultLogger,
    networkDelay: 15 * utils.sleep.SECONDS,
    
};




const _check: RenJSConfig = defaultRenJSConfig;
