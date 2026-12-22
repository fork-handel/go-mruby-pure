import {BehaviorSubject} from 'rxjs';

import type {Font} from '@/components/logged_in/admin-settings/fonts/fonts';

export type FontsState = {
    fonts: Font[];
    loading: boolean;
    loaded: boolean;
};

const defaultState: FontsState = {fonts: [], loading: false, loaded: false};

export const subject = new BehaviorSubject<FontsState>(defaultState);

export const getFontsState = () => subject.value;

export function setFontsState(next: Partial<FontsState>) {
    subject.next({...subject.value, ...next});
}

export function resetFontsState() {
    subject.next(defaultState);
}
