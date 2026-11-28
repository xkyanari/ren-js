

import { EventEmitter } from "events";

import { Web3PromiEvent } from "../libraries/promiEvent";


export class EventEmitterTyped<
    
    EventTypes extends { [event: string]: any[] } = {},
> {
    
    public readonly emit: <Event extends keyof EventTypes>(
        event: Event,
        ...args: EventTypes[Event]
    ) => boolean; 
    
    public readonly removeListener: EventEmitter["removeListener"];
    
    public readonly on: <Event extends keyof EventTypes>(
        event: Event,
        callback: (...values: EventTypes[Event]) => void | Promise<void>,
    ) => this;
    
    public readonly once: <Event extends keyof EventTypes>(
        event: Event,
        callback: (...values: EventTypes[Event]) => void | Promise<void>,
    ) => this;
    
    public readonly listenerCount: (event: string | symbol) => number;
}


export const eventEmitter = <
    
    EventTypes extends { [event: string]: any[] } = {},
>(): EventEmitterTyped<EventTypes> =>
    new EventEmitter() as unknown as EventEmitterTyped<EventTypes>;


export type PromiEvent<
    T,
    
    EventTypes extends { [event: string]: any[] } = {},
> = Web3PromiEvent<T, EventTypes> & Promise<T>;
