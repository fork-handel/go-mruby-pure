import { createContext, useContext } from "react";

import { Theme } from "../helpers/interfaces";
import { theme } from "./theme";

const ThemeContext = createContext<Theme>(theme);

export const ThemeProvider = ThemeContext.Provider;

export const useTheme = () => useContext(ThemeContext);
