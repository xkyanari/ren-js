




import { EventEmitter } from "events";

import { EventEmitterTyped } from "../../types/eventEmitter";


export class Web3PromiEvent<
    T,
    
    EventTypes extends { [event: string]: any[] } = {},
> extends EventEmitterTyped<EventTypes> {
    public readonly [Symbol.toStringTag]: "Promise" = "Promise";
    public readonly promise: Promise<T>;
    
    public resolve: (value: T | PromiseLike<T>) => void;
    
    public reject: (reason?: any) => void;
    public eventEmitter: EventEmitterTyped<EventTypes>;
    private _cancelled: boolean;

    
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
    
    public readonly _cancel: () => void;
    
    public readonly _resume: () => void;
    
    public readonly _isCancelled: () => boolean;
    
    public readonly then: Promise<T>["then"];
    
    public readonly catch: Promise<T>["catch"];
    
    public readonly finally: Promise<T>["finally"];

    
    public constructor(eventEmitter?: EventEmitterTyped<EventTypes>) {
        super();
        this.promise = new Promise<T>((resolve, reject) => {
            this.resolve = resolve;
            this.reject = reject;
        });

        this._cancelled = false;

        this.eventEmitter =
            eventEmitter ||
            (new EventEmitter() as unknown as EventEmitterTyped<EventTypes>);

        return new Proxy(this, {
            
            get: this.proxyHandler,
        });
    }

    
    public proxyHandler = (
        target: Web3PromiEvent<T, EventTypes>,
        name: string,
    ): unknown => {
        if (name === "resolve" || name === "reject") {
            
            return target[name];
        }

        if (name === "then") {
            return target.promise.then.bind(target.promise);
        }

        if (name === "catch") {
            return target.promise.catch.bind(target.promise);
        }

        if (name === "_cancel") {
            return () => {
                this._cancelled = true;
            };
        }

        if (name === "_isCancelled") {
            return () => this._cancelled === true;
        }

        if (name === "_resume") {
            return () => {
                this._cancelled = false;
            };
        }

        
        if ((target.eventEmitter as any)[name]) {
            
            return (target.eventEmitter as any)[name];
        }

        return;
    };
}
