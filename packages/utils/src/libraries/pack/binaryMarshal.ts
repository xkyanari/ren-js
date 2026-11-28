import BigNumber from "bignumber.js";

import { ErrorWithCode, RenJSError } from "../../errors";
import { utils } from "../../internal";
import { isPackListType, isPackStructType } from "./common";
import {
    PackListType,
    PackPrimitive,
    PackStructType,
    PackTypeDefinition,
    TypedPackValue,
} from "./types";




export const encodePackType = (type: PackTypeDefinition): number => {
    
    switch (type) {
        case "nil":
            return 0;

        
        case PackPrimitive.Bool:
            return 1;
        
        case PackPrimitive.U8:
            return 2;
        
        case PackPrimitive.U16:
            return 3;
        
        case PackPrimitive.U32:
            return 4;
        
        case PackPrimitive.U64:
            return 5;
        
        case PackPrimitive.U128:
            return 6;
        
        case PackPrimitive.U256:
            return 7;

        
        case PackPrimitive.Str:
            return 10;
        
        case PackPrimitive.Bytes:
            return 11;
        
        case PackPrimitive.Bytes32:
            return 12;
        
        case PackPrimitive.Bytes65:
            return 13;
    }

    
    if (typeof type === "object" && Object.keys(type).length === 1) {
        switch (Object.keys(type)[0]) {
            
            
            case "struct":
                return 20;
            
            
            case "list":
                return 21;
        }
    }

    throw new Error(`Unknown type ${String(type)}.`);
};


export const encodeUint = (
    value: BigNumber | string | number,
    bits: number,
): Uint8Array => {
    try {
        return utils.toNBytes(
            typeof value === "number"
                ? value
                : BigNumber.isBigNumber(value)
                ? value.toFixed()
                : value.toString(),
            bits / 8,
        );
    } catch (error: unknown) {
        throw ErrorWithCode.updateError(
            error,
            (error as ErrorWithCode).code || RenJSError.INTERNAL_ERROR,
            `Unable to encode uint${bits} '${String(value)}'`,
        );
    }
};

export const encodeU =
    (bits: number) =>
    (value: BigNumber | string | number): Uint8Array =>
        encodeUint(value, bits);
export const encodeU8 = encodeU(8);
export const encodeU16 = encodeU(16);
export const encodeU32 = encodeU(32);
export const encodeU64 = encodeU(64);
export const encodeU128 = encodeU(128);
export const encodeU256 = encodeU(256);

export const withLength = (value: Uint8Array): Uint8Array =>
    utils.concat([encodeU32(value.length), value]);


export const encodeString = (value: string): Uint8Array =>
    withLength(utils.fromUTF8String(value));


export const encodePackStructType = (type: PackStructType): Uint8Array => {
    const length = encodeU32(type.struct.length);

    return utils.concat([
        new Uint8Array([encodePackType(type)]),
        length,
        ...type.struct.map((field) => {
            const keys = Object.keys(field);
            if (keys.length === 0) {
                throw new Error(`Invalid struct field with no entries.`);
            }
            if (keys.length > 1) {
                throw new Error(`Invalid struct field with multiple entries.`);
            }
            const key = Object.keys(field)[0];
            const fieldType = field[key];
            return utils.concat([
                encodeString(key),
                encodePackTypeDefinition(fieldType),
            ]);
        }),
    ]);
};


export const encodePackListType = (type: PackListType): Uint8Array =>
    utils.concat([
        new Uint8Array([encodePackType(type)]),
        encodePackTypeDefinition(type.list),
    ]);


export const encodePackTypeDefinition = (
    type: PackTypeDefinition,
): Uint8Array => {
    if (isPackStructType(type)) {
        return encodePackStructType(type);
    } else if (isPackListType(type)) {
        return encodePackListType(type);
    } else if (typeof type === "string") {
        return new Uint8Array([encodePackType(type)]);
    }
    throw new Error(`Unable to encode type ${String(type)}.`);
};




export const encodePackPrimitive = (
    type: PackPrimitive,
    
    value: any,
): Uint8Array => {
    switch (type) {
        
        case PackPrimitive.Bool:
            return encodeU8(value ? 1 : 0);
        
        case PackPrimitive.U8:
            return encodeU8(value);
        case PackPrimitive.U16:
            return encodeU16(value);
        case PackPrimitive.U32:
            return encodeU32(value);
        case PackPrimitive.U64:
            return encodeU64(value);
        case PackPrimitive.U128:
            return encodeU128(value);
        case PackPrimitive.U256:
            return encodeU256(value);
        
        case PackPrimitive.Str: {
            return encodeString(value);
        }
        
        case PackPrimitive.Bytes: {
            return withLength(
                value instanceof Uint8Array
                    ? value
                    : 
                      utils.fromBase64(value),
            );
        }
        case PackPrimitive.Bytes32:
        case PackPrimitive.Bytes65:
            return value instanceof Uint8Array
                ? value
                : 
                  utils.fromBase64(value);
    }
};


export const encodePackStruct = (
    type: PackStructType,
    value: unknown,
): Uint8Array =>
    utils.concat(
        type.struct.map((member) => {
            const keys = Object.keys(member);
            if (keys.length === 0) {
                throw new Error(`Invalid struct member with no entries.`);
            }
            if (keys.length > 1) {
                throw new Error(`Invalid struct member with multiple entries.`);
            }
            if (typeof value !== "object") {
                throw new Error(
                    `Invalid struct value of type "${typeof value}".`,
                );
            }
            if (value === null) {
                throw new Error(`Invalid struct value "null".`);
            }
            const key = Object.keys(member)[0];
            const memberType = member[key];
            try {
                return encodePackValue(memberType, value[key]);
            } catch (error: unknown) {
                throw ErrorWithCode.updateError(
                    error,
                    (error as ErrorWithCode).code || RenJSError.INTERNAL_ERROR,
                    `Unable to encode struct field ${key}`,
                );
            }
        }),
    );


export const encodeListStruct = (
    type: PackListType,
    value: unknown[],
): Uint8Array => {
    const subtype = type.list;
    return utils.concat(
        value.map((element, i) => {
            try {
                return encodePackValue(subtype, element);
            } catch (error: unknown) {
                if (error instanceof Error) {
                    error.message = `Unable to encode array element #${i}: ${String(
                        error.message,
                    )}`;
                }
                throw error;
            }
        }),
    );
};


export const encodePackValue = (
    type: PackTypeDefinition,
    
    value: any,
): Uint8Array => {
    if (isPackStructType(type)) {
        return encodePackStruct(type, value);
    } else if (isPackListType(type)) {
        return encodeListStruct(type, value);
    } else if (typeof type === "string") {
        if (type === "nil") return new Uint8Array();
        return encodePackPrimitive(type, value);
    }
    throw new Error(
        `Unknown value type ${String(type)}${
            !type ? ` for value ${String(value)}` : ""
        }`,
    );
};


export const encodeTypedPackValue = ({ t, v }: TypedPackValue): Uint8Array => {
    try {
        const encodedType = encodePackTypeDefinition(t);
        const encodedValue = encodePackValue(t, v);
        return utils.concat([encodedType, encodedValue]);
    } catch (error: unknown) {
        if (error instanceof Error) {
            error.message = `Error encoding typed pack value: ${error.message}`;
            throw error;
        }
        throw new Error(
            `Error encoding typed pack value: ${utils.extractError(error)}`,
        );
    }
};
