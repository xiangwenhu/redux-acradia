export interface StoreAPI<S> {
    setState: (partial: Partial<S> | ((state: S) => Partial<S>),
        replace?: boolean) => void;
    getState: () => S;
    getInitialState?: () => S;
}


export type StateCreator<S, A> = (
    setState: (partial: Partial<S> | ((state: S) => Partial<S>), replace?: boolean) => void,
    getState: () => S
) => { state: S; actions: A };
