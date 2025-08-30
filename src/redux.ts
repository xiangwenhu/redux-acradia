import type { Store } from 'redux';
import { buildActionType, pickData } from './util';

// Action type for syncing state in the slice
export const ACTION_SYNC_STATE = 'ACRADIA/SYNC_STATE';

// Internal reference to the Redux store instance
let __store__: Store<any> | undefined;

/**
 * Connects the Redux store instance to the module.
 * @param store - The Redux store to connect.
 */
export function connectStore(store: Store<any>) {
    __store__ = store;
}

/**
 * Retrieves the connected Redux store instance.
 * Throws an error if the store is not connected.
 */
export function getStore() {
    if (!__store__) {
        throw new Error('Store is not connected, please call connectStore first.');
    }
    return __store__;
}

/**
 * Gets the state of a specific slice by namespace.
 * @param namespace - The slice namespace in the Redux store.
 */
export function getSliceState<S>(namespace: string): S {
    const store = getStore();
    return store.getState()[namespace];
}

/**
 * Wraps original action creators to inject dispatch and getState.
 * Only function properties are wrapped.
 * @param oriAction - The original actions object.
 */
export function createActions<T extends Object>(oriAction: T) {
    const actions: Partial<T> = {};
    Object.keys(oriAction).forEach((key) => {
        const func = oriAction[key as keyof T];
        if (typeof func === 'function') {
            (actions as any)[key] = (...args: any[]) => {
                const store = getStore();
                return (func as any)(...args, store.dispatch, store.getState);
            }
        }
    })
    return actions;
}

/**
 * Creates a reducer for a specific slice namespace.
 * Handles state synchronization actions.
 * @param namespace - The slice namespace.
 * @param initialState - The initial state of the slice.
 */
export function createReducer<S>(namespace: string, initialState: S) {
    const actionType = buildActionType(namespace, ACTION_SYNC_STATE);
    return function reducer(state = pickData(initialState as Object), action: any) {
        if (action.type === actionType && Object.keys(action.payload).length > 0) {
            return {
                ...state,
                ...action.payload,
            }
        }
        return state;
    }
}