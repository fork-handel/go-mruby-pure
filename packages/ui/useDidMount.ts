import {useEffect, type EffectCallback} from 'react';

// This funciton exists so that the behaviour is testable/provable.
// We could simply useEffect but this makes intention explicit.
export default function useDidMount(callback: EffectCallback) {
    useEffect(callback, []);
}
