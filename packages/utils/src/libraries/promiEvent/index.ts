/**
 * @file PromiEvent.js
 * @author Fabian Vogelsteller <fabian@ethereum.org>, Samuel Furter <samuel@ethereum.org>
 * 2018
 */

/* eslint-disable @typescript-eslint/ban-ts-comment */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { EventEmitter } from "events";

import { EventEmitterTyped } from "../../types/eventEmitter";

/** PromiEvent implementation, modified from the Web3 PromiEvent. */
export class Web3PromiEvent<
    T,
    EventTypes extends { [event: string]: any[] } = {},
> extends EventEmitterTyped<EventTypes> {
    public readonly [Symbol.toStringTag]: "Promise" = "Promise";
    public readonly promise: Promise<T>;
    // @ts-ignore
    public resolve: (value: T | PromiseLike<T>) => void;
    // @ts-ignore
    public reject: (reason?: any) => void;
    public eventEmitter: EventEmitterTyped<EventTypes>;
    private _cancelled: boolean;

    // @ts-ignore
    public readonly emit: <Event extends keyof EventTypes>(
        event: Event,
        ...args: EventTypes[Event]
    ) => boolean;
    // @ts-ignore
    public readonly removeListener: EventEmitter["removeListener"];
    // @ts-ignore
    public readonly on: <Event extends keyof EventTypes>(
        event: Event,
        callback: (...values: EventTypes[Event]) => void | Promise<void>,
    ) => this;
    // @ts-ignore
    public readonly once: <Event extends keyof EventTypes>(
        event: Event,
        callback: (...values: EventTypes[Event]) => void | Promise<void>,
    ) => this;
    // @ts-ignore
    public readonly listenerCount: (event: string | symbol) => number;
    // @ts-ignore
    public readonly _cancel: () => void;
    // @ts-ignore
    public readonly _resume: () => void;
    // @ts-ignore
    public readonly _isCancelled: () => boolean;
    // @ts-ignore
    public readonly then: Promise<T>["then"];
    // @ts-ignore
    public readonly catch: Promise<T>["catch"];
    // @ts-ignore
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
