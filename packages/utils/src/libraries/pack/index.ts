import * as binaryMarshal from "./binaryMarshal";
import { isPackListType, isPackStructType } from "./common";
import * as unmarshal from "./unmarshal";

export * from "./types";


export const pack = {
    isPackStructType,
    isPackListType,
    binaryMarshal,
    unmarshal,
};
