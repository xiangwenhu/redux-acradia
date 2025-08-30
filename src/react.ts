import { useMemo } from 'react';
import { shallowEqual, useSelector } from 'react-redux';
import type { StateCreator, StoreAPI } from './types';
import { ACTION_SYNC_STATE, createActions, createReducer, getSliceState, getStore } from './redux';
import { buildActionType } from './util';

// Store configuration options, including namespace
type StoreOptions = { namespace: string };

// Maps action creators to their callable signatures
type ActionsOf<T> = {
    [K in keyof T]: T[K] extends (...args: infer P) => any ? (...args: P) => void : never
}

/**
 * Returns a custom hook for selecting state from a specific Redux slice.
 * @param namespace - The slice namespace in the Redux store.
 */
function createUseReduxState<S>(namespace: string) {
    const sliceSelector = (state: any) => state[namespace];

    /**
     * Selects and memoizes state from the Redux slice.
     * @param selector - Optional selector function to pick part of the slice state.
     */
    return function useReduxState<U = S>(selector?: (state: S) => U): U {
        const state = useSelector(sliceSelector, shallowEqual);
        return useMemo(() => {
            if (selector) return selector(state);
            return state as U;
        }, [state, selector]);
    }
}

/**
 * Returns a custom hook for selecting actions.
 * @param actions - The actions object to provide to components.
 */
function createUseAction<A>(actions: ActionsOf<A>) {
    /**
     * Selects and memoizes actions.
     * @param selector - Optional selector function to pick part of the actions.
     */
    return function useAction<U = ActionsOf<A>>(selector?: (actions: ActionsOf<A>) => U): U {
        return useMemo(() => {
            if (selector) return selector(actions);
            return actions as U;
        }, [actions, selector]);
    }
}

/**
 * Creates Redux slice logic, hooks, and actions for a given namespace.
 * @param options - Store configuration options (namespace).
 * @param createState - Function to initialize state and actions.
 */
function createImpl<S, A>(options: StoreOptions, createState: StateCreator<S, A>) {
    const { namespace } = options;

    // Store API for getting and setting state in the slice
    const api: StoreAPI<S> = {
        /**
         * Gets the current state of the slice.
         */
        getState() {
            return getSliceState<S>(namespace);
        },
        /**
         * Sets the state of the slice, either merging or replacing.
         * @param partial - Partial state or updater function.
         * @param replace - If true, replaces the state; otherwise merges.
         */
        setState(partial: Partial<S> | ((state: S) => Partial<S>), replace?: boolean) {
            const store = getStore();
            const currentState = getSliceState<S>(namespace);

            const nextSat = typeof partial === 'function' ? partial(currentState) : partial;
            const nextState = replace ? nextSat : { ...currentState, ...nextSat };

            // Dispatches the state update to Redux
            return store.dispatch({
                type: buildActionType(namespace, ACTION_SYNC_STATE),
                payload: nextState
            });
        }
    }

    // Initialize state and actions using the provided state creator
    const { state: initialState, actions: oriActions } = createState(api.setState, api.getState);

    // Create reducer for the slice
    const reducer = createReducer(namespace, initialState);

    // Wrap original actions for dispatching
    const actions: ActionsOf<A> = createActions(oriActions as Object) as ActionsOf<A>;

    // Create custom hooks for state and actions
    const useReduxState = createUseReduxState<S>(namespace);
    const useAction = createUseAction<A>(actions);

    // Return all slice utilities and hooks
    return {
        namespace,
        reducer,
        useReduxState,
        useAction,
        actions,
        ...api
    }
}

/**
 * Factory function to create a Redux slice with hooks and actions.
 * @param options - Store configuration options (namespace).
 * @param createState - Function to initialize state and actions.
 */
export const create = <S, A>(options: StoreOptions, createState: StateCreator<S, A>) => {
    return createImpl<S, A>(options, createState);
}