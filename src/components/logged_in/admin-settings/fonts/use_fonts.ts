import {useState} from 'react';

import useDidMount from '@/hooks/useDidMount';
import {getFontsState, subject, type FontsState} from '@/components/logged_in/admin-settings/fonts/fonts_store';

export const useFonts = () => {
    const [state, setState] = useState<FontsState>(getFontsState());

    useDidMount(() => {
        const sub = subject.subscribe(setState);
        return () => sub.unsubscribe();
    });

    return state;
};
