import { expect } from "chai";
import { describe, it } from "mocha";

import { Ox } from "../src/internal/common";
import { PackPrimitive, TypedPackValue } from "../src/libraries/pack";
import { generateTransactionHash } from "../src/renVMHashes";

describe("txHash", () => {
    it("Hash transaction", () => {
        const expected =
            "0xc4e423c339ffb1c1bd37b6493a4f209391fb498466bb257fc565ba904804af5a";

        const packValue: TypedPackValue = {
            t: {
                struct: [
                    { amount: PackPrimitive.U256 },
                    { token: PackPrimitive.Str },
                    { to: PackPrimitive.Str },
                    { nonce: PackPrimitive.Bytes32 },
                ],
            },
            v: {
                amount: "92010210325214225514040705701652972196351460568772244563366741439829733769155",
                nonce: "30ZID9-_eN_H8f6l39OltGaPXEjhbghrryiFK-sBqdQ",
                to: "󂅬򻓷𠱕𳿶񹀧򴲋񷅰򢯾󺩛𵵜񇦡󬵏󥉝󌳺򷏔񋵙򝐌󂐣񲨮𳗅챻𥻆󤪏􅂙󼀾򮀣񣖨򌡋󷔵󏪣𱁥󒊋򘜺򩑞򖨵󜰪𞵫𘫰򣂱񳱨񬵪񲻘ﱻ򵀭񄟬󝌼񛵹𚊩󟈻岳򜀣󟵖񧯗􏇦𻑳󘩢򍂦𥣔򙞓𥼒󤋊󽢕􂭶󩣥󼉵񕡺򡍴򖛛񥼱򱱛󞥫񶍑𸕹񍵐󶑺󙩫读𔩲鏌򕰸񎯰򆌻򤎛󽭮󔩸񬳣􇊍簬󵔕􊋦",
                token: "򵀨𬀢򔳩񯯆񅗶󁆣񭧯񅼔򐋦񧯳䪢􁰱򙆥󮧱􈣡󖕊뭃򃭁𲨵񓭤򰱰󩶒򤩾򩬳󝊾񉪰򇅅󊡩񋗭𝗌򜪿󰙹򤔥󒔩򵂙󓺔󈗚㱅򵏩򔿢󐪝󺄡򝰓𡧤񏓞񥝝􏰪끭䟸芪𖊢񤈪󁶨𤽺󿙪򩎗򞴆򲔢񩌆񺲛纺󙿓򅿉󰉖󃛍򸯚󒭶𵌫򤄳𶬊𤀏𮳠򂔜򵴊󻝧򆁛񹱺󛾸𺤄񏋊󘦑򣟧",
            },
        };

        
        

        

        expect(
            Ox(generateTransactionHash("0", "BTC/fromEthereum", packValue)),
        ).to.equal(expected);
    });
});
