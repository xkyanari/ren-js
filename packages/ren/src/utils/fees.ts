import { RenVMProvider } from "@renproject/provider";
import {
    Chain,
    ErrorWithCode,
    isContractChain,
    isDepositChain,
    RenJSError,
} from "@renproject/utils";
import BigNumber from "bignumber.js";

export const BIP_DENOMINATOR = 10000;


export interface GatewayFees {
    
    fixedFee: BigNumber;

    
    variableFee: number;

    
    minimumAmount: BigNumber;

    
    estimateOutput: (
        input:
            | BigNumber
            | string
            | number
            | { amount: string; convertUnit?: boolean },
    ) => BigNumber;
}


const assetGasDivisors = {
    LUNA: 5,
};

export const estimateTransactionFee = async (
    renVM: RenVMProvider,
    asset: string,
    fromChain: Chain,
    toChain: Chain,
): Promise<GatewayFees> => {
    
    
    const [
        blockState,

        isLockAssetOnFromChain,
        isLockAssetOnToChain,
        isMintAssetOnFromChain,
        isMintAssetOnToChain,

        decimalsOnFromChain,
        decimalsOnToChain,
        isDepositAssetOnFromChain,
        isDepositAssetOnToChain,
    ] = await Promise.all([
        renVM.queryBlockState(asset, 5),
        fromChain.isLockAsset(asset),
        toChain.isLockAsset(asset),
        isContractChain(fromChain) && fromChain.isMintAsset(asset),
        isContractChain(toChain) && toChain.isMintAsset(asset),
        fromChain.assetDecimals(asset),
        toChain.assetDecimals(asset),
        isDepositChain(fromChain) && fromChain.isDepositAsset(asset),
        isDepositChain(toChain) && toChain.isDepositAsset(asset),
    ]);

    if (!isLockAssetOnFromChain && !isMintAssetOnFromChain) {
        throw ErrorWithCode.updateError(
            new Error(`Asset not supported by chain ${fromChain.chain}.`),
            RenJSError.PARAMETER_ERROR,
        );
    }

    if (!isLockAssetOnToChain && !isMintAssetOnToChain) {
        throw ErrorWithCode.updateError(
            new Error(`Asset not supported by chain ${toChain.chain}.`),
            RenJSError.PARAMETER_ERROR,
        );
    }

    const isLockAndMint = isLockAssetOnFromChain;
    const isBurnAndRelease = isLockAssetOnToChain;
    

    if (!blockState[asset]) {
        throw ErrorWithCode.updateError(
            new Error(`No fee details found for ${asset}`),
            RenJSError.UNKNOWN_ERROR,
        );
    }

    const {
        gasLimit,
        gasCap,
        minimumAmount: minimumBeforeFees,
        dustAmount,
    } = blockState[asset];

    
    
    const feesChain = isBurnAndRelease ? fromChain.chain : toChain.chain;
    const mintAndBurnFees = blockState[asset].fees.chains.filter(
        (chainFees) => chainFees.chain === feesChain,
    )[0];

    
    const nativeDecimals = Math.max(decimalsOnFromChain, decimalsOnToChain);

    const requiresTransfer =
        (isLockAndMint && isDepositAssetOnFromChain) ||
        (isBurnAndRelease && isDepositAssetOnToChain);

    const fixedFee = requiresTransfer
        ? gasLimit
              .times(gasCap)
              .shiftedBy(-assetGasDivisors[asset] || 0)
              .plus(isBurnAndRelease ? dustAmount.plus(1) : 0)
        : new BigNumber(0);

    const mintFee =
        mintAndBurnFees && mintAndBurnFees.mintFee
            ? mintAndBurnFees.mintFee.toNumber()
            : 15;
    const burnFee =
        mintAndBurnFees && mintAndBurnFees.burnFee
            ? mintAndBurnFees.burnFee.toNumber()
            : 15;
    const burnAndMintFee =
        mintAndBurnFees && mintAndBurnFees.burnAndMintFee
            ? mintAndBurnFees.burnAndMintFee.toNumber()
            : 15;

    const variableFee: number = isLockAndMint
        ? mintFee
        : isBurnAndRelease
        ? burnFee
        : burnAndMintFee;

    const minimumAmount = minimumBeforeFees
        .plus(fixedFee)
        .plus(
            minimumBeforeFees
                .plus(fixedFee)
                .times(variableFee)
                .dividedBy(BIP_DENOMINATOR)
                .decimalPlaces(0, BigNumber.ROUND_DOWN),
        );

    const estimateOutput = (
        input:
            | BigNumber
            | string
            | number
            | { amount: BigNumber | string | number; convertUnit?: boolean },
    ): BigNumber => {
        const amount =
            BigNumber.isBigNumber(input) ||
            typeof input === "string" ||
            typeof input === "number"
                ? input
                : input.amount;
        const convertUnit =
            typeof input === "object" && !BigNumber.isBigNumber(input)
                ? input.convertUnit || false
                : false;

        const amountBN = new BigNumber(amount).shiftedBy(
            convertUnit ? nativeDecimals : 0,
        );

        if (amountBN.isLessThan(minimumAmount)) {
            return new BigNumber(0);
        }

        if (isLockAndMint) {
            return BigNumber.max(
                amountBN
                    .minus(fixedFee)
                    .times(BIP_DENOMINATOR - variableFee)
                    .dividedBy(BIP_DENOMINATOR)
                    .decimalPlaces(0, BigNumber.ROUND_DOWN),
                0,
            ).shiftedBy(convertUnit ? -nativeDecimals : 0);
        } else if (isBurnAndRelease) {
            return BigNumber.max(
                amountBN
                    .times(BIP_DENOMINATOR - variableFee)
                    .dividedBy(BIP_DENOMINATOR)
                    .minus(fixedFee)
                    .decimalPlaces(0, BigNumber.ROUND_DOWN),
                0,
            ).shiftedBy(convertUnit ? -nativeDecimals : 0);
        } else {
            
            
            return BigNumber.max(
                amountBN
                    .times(BIP_DENOMINATOR - variableFee)
                    .dividedBy(BIP_DENOMINATOR)
                    .decimalPlaces(0, BigNumber.ROUND_DOWN),
                0,
            ).shiftedBy(convertUnit ? -nativeDecimals : 0);
        }
    };

    return {
        fixedFee,
        variableFee,
        minimumAmount,
        estimateOutput,
    };
};
