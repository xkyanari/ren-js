import {
    Chain,
    ErrorWithCode,
    InputType,
    isContractChain,
    OutputType,
    RenJSError,
} from "@renproject/utils";


export const getInputAndOutputTypes = async ({
    asset,
    fromChain,
    toChain,
}: {
    asset: string;
    fromChain: Chain;
    toChain: Chain;
}): Promise<{
    inputType: InputType;
    outputType: OutputType;
    selector: string;
}> => {
    const [
        isLockAssetOnFromChain,
        isLockAssetOnToChain,
        isMintAssetOnFromChain,
        isMintAssetOnToChain,
    ] = await Promise.all([
        fromChain.isLockAsset(asset),
        toChain.isLockAsset(asset),
        isContractChain(fromChain) && fromChain.isMintAsset(asset),
        isContractChain(toChain) && toChain.isMintAsset(asset),
    ]);

    if (isLockAssetOnToChain) {
        

        if (!isContractChain(fromChain)) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Cannot burn from non-contract chain ${fromChain.chain}.`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }
        if (!isMintAssetOnFromChain) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Asset '${asset}' is not supported on ${fromChain.chain}.`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }
        return {
            inputType: InputType.Burn,
            outputType: OutputType.Release,
            selector: `${asset}/from${fromChain.chain}`,
        };
    } else if (isLockAssetOnFromChain) {
        

        if (!isContractChain(toChain)) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Cannot mint to non-contract chain ${toChain.chain}.`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }
        if (!isMintAssetOnToChain) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Asset '${asset}' is not supported on ${toChain.chain}.`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }
        return {
            inputType: InputType.Lock,
            outputType: OutputType.Mint,
            selector: `${asset}/to${toChain.chain}`,
        };
    } else {
        

        if (!isContractChain(toChain)) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Cannot mint to non-contract chain ${toChain.chain}.`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }
        if (!isMintAssetOnToChain) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Asset '${asset}' is not supported on ${toChain.chain}.`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }

        if (!isContractChain(fromChain)) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Cannot burn from non-contract chain ${fromChain.chain}.`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }
        if (!isMintAssetOnFromChain) {
            throw ErrorWithCode.updateError(
                new Error(
                    `Asset '${asset}' is not supported on ${fromChain.chain}.`,
                ),
                RenJSError.PARAMETER_ERROR,
            );
        }

        return {
            inputType: InputType.Burn,
            outputType: OutputType.Mint,
            selector: `${asset}/from${fromChain.chain}_to${toChain.chain}`,
        };
    }
};
