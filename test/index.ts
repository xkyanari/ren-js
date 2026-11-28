

import { Ethereum } from "packages/chains/chains-ethereum/src";
import { BinanceSmartChain } from "packages/chains/chains/src";
import RenJS from "packages/ren/src";
import { RenNetwork } from "packages/utils";

import { initializeChain } from "./utils/testUtils";

const network = RenNetwork.Testnet;

const main = async () => {
    
    const ethereum = initializeChain(Ethereum, network);
    const bsc = initializeChain(BinanceSmartChain, network);

    
    
    const renJS = new RenJS(network).withChains(ethereum, bsc);

    
    const gateway = await renJS.gateway({
        asset: ethereum.assets.DAI,
        from: ethereum.Account({ amount: 2, convertUnit: true }),
        to: bsc.Account(),
    });

    
    console.debug("Fees", gateway.fees);

    
    await gateway.inSetup.approval.submit({
        txConfig: {
            gasLimit: 1000000,
        },
    });
    
    
    await gateway.inSetup.approval.wait();

    
    await gateway.in.submit().on("progress", console.debug);
    await gateway.in.wait(1);

    await new Promise<void>((resolve, reject) => {
        gateway.on("transaction", (tx) => {
            (async () => {
                
                
                console.debug(tx.params);

                
                await tx.in.wait();

                
                await tx.renVM.submit().on("progress", console.debug);
                await tx.renVM.wait();

                
                
                await tx.out.submit({
                    txConfig: {
                        gasLimit: 1000000,
                    },
                });
                await tx.out.wait();

                
                
                
                const outTx = tx.out.progress.transaction;
                console.debug("Done:", outTx.txHash);

                resolve();
            })().catch(reject);
        });
    });
};

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
