import { createContext, useContext } from "react";

import { Theme } from "@/types/timeline/interfaces";
import { theme } from "@/lib/timeline/theme";

const ThemeContext = createContext<Theme>(theme);

export const ThemeProvider = ThemeContext.Provider;

export const useTheme = () => useContext(ThemeContext);
