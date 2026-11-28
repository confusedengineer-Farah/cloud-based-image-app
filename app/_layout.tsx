// Root Layout - Theme provider and navigation setup

import React from 'react';
import { Stack, Slot, Redirect } from 'expo-router';
import { ThemeProvider } from '../src/contexts/ThemeContext';
import { ToastProvider } from '../src/components/common/Toast';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Stack
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="(auth)" options={{ presentation: 'modal' }} />
          <Stack.Screen name="(tabs)" />
          <Redirect href="/(tabs)" />
        </Stack>
      </ToastProvider>
    </ThemeProvider>
  );
}