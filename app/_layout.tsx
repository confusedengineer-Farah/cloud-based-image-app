// Root Layout - Theme provider and navigation setup

import React from 'react';
import { Slot } from 'expo-router';
import { ThemeProvider } from '../src/contexts/ThemeContext';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Slot />
    </ThemeProvider>
  );
}