import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

// false di server dan render pertama, supaya data localStorage tidak memicu hydration mismatch.
export const useMounted = () => useSyncExternalStore(subscribe, () => true, () => false);
