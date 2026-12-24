import {createContext, useContext} from 'react';

import type {Theme} from '@/types/timeline/interfaces';
import {theme} from './theme';

const ThemeContext = createContext<Theme>(theme);

export const ThemeProvider = ThemeContext.Provider;

export const useTheme = () => useContext(ThemeContext);
