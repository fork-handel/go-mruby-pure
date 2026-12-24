import type {MatrixThemeOverride} from 'react-native-matrix';

/** The chat's palette in the light and dark appearance of the host; the accent is the host's blue. */
export const chatTheme = (dark: boolean): MatrixThemeOverride => ({
    colors: {
        accent: '#3584e4',
        bubbleOwn: '#3584e4',
        ...(dark
            ? {
                  background: '#242424',
                  surface: '#303030',
                  bubbleOther: '#3d3d3d',
                  textPrimary: '#ffffff',
                  textSecondary: '#9a9996',
                  border: '#454545',
              }
            : {}),
    },
});
