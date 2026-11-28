import { PackListType, PackStructType } from "./types";


export const isPackStructType = (type: unknown): type is PackStructType =>
    typeof type === "object" &&
    type !== null &&
    Object.keys(type).length === 1 &&
    (type as PackStructType).struct !== undefined &&
    Array.isArray((type as PackStructType).struct);


export const isPackListType = (type: unknown): type is PackListType =>
    typeof type === "object" && (type as PackListType).list !== undefined;
