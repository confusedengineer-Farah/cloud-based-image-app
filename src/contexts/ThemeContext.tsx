// Theme Context - Manages light/dark mode with persistence

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Colors } from '@constants/colors';
import { Spacing } from '@constants/spacing';
import { Typography } from '@constants/typography';

// Re-export the Theme type from theme/index
import { Theme, ThemeMode } from '../theme';

const THEME_STORAGE_KEY = 'app_theme_mode';

// Default themes
const lightTheme = {
  mode: 'light' as ThemeMode,
  colors: Colors.light,
  spacing: Spacing,
  typography: Typography,
};

const darkTheme = {
  mode: 'dark' as ThemeMode,
  colors: Colors.dark,
  spacing: Spacing,
  typography: Typography,
};

interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [isLoaded, setIsLoaded] = useState(false);

  // Load saved theme on mount
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const saved = await SecureStore.getItemAsync(THEME_STORAGE_KEY);
        if (saved && (saved === 'light' || saved === 'dark')) {
          setModeState(saved as ThemeMode);
        } else if (systemColorScheme) {
          setModeState(systemColorScheme);
        }
      } catch (error) {
        console.warn('Failed to load theme:', error);
        if (systemColorScheme) {
          setModeState(systemColorScheme);
        }
      } finally {
        setIsLoaded(true);
      }
    };

    loadTheme();
  }, [systemColorScheme]);

  // Save theme when it changes
  const setMode = useCallback(async (newMode: ThemeMode) => {
    try {
      await SecureStore.setItemAsync(THEME_STORAGE_KEY, newMode);
      setModeState(newMode);
    } catch (error) {
      console.warn('Failed to save theme:', error);
      setModeState(newMode); // Still update UI even if save fails
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setMode(mode === 'light' ? 'dark' : 'light');
  }, [mode, setMode]);

  const theme = mode === 'light' ? lightTheme : darkTheme;

  // Don't render children until theme is loaded to avoid flash
  if (!isLoaded) {
    return null;
  }

  return (
    <ThemeContext.Provider value={{ theme, mode, toggleTheme, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Hook to get just the theme object (for components that don't need to toggle)
export const useThemeValue = (): Theme => {
  const { theme } = useTheme();
  return theme;
};

// Hook to get current mode
export const useThemeMode = (): ThemeMode => {
  const { mode } = useTheme();
  return mode;
};

// Hook to get mode and setter
export const useThemeModeState = (): { mode: ThemeMode; setMode: (mode: ThemeMode) => void } => {
  const { mode, setMode } = useTheme();
  return { mode, setMode };
};