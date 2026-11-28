// Toast Component Tests

import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import { ToastProvider, useToast } from '../Toast';

// Mock theme
jest.mock('@/theme', () => ({
  useThemeValue: () => ({
    mode: 'light',
    colors: {
      primary: '#C47A5C',
      textInverse: '#FFFFFF',
      success: '#6B8E5C',
      error: '#B85C5C',
      warning: '#C49A3C',
      info: '#5C8EB8',
    },
  }),
  semanticColors: {
    primary: (theme: any) => theme.colors.primary,
    textInverse: (theme: any) => theme.colors.textInverse,
    success: (theme: any) => theme.colors.success,
    error: (theme: any) => theme.colors.error,
    warning: (theme: any) => theme.colors.warning,
    info: (theme: any) => theme.colors.info,
  },
  borderRadius: { md: 12 },
  Spacing: { xs: 4, sm: 8, md: 16, lg: 24 },
}));

const TestComponent = () => {
  const { showToast } = useToast();
  return (
    <>
      <Button title="Show Success" onPress={() => showToast('Success!', 'success')} testID="btn-success" />
      <Button title="Show Error" onPress={() => showToast('Error!', 'error')} testID="btn-error" />
      <Button title="Show Warning" onPress={() => showToast('Warning!', 'warning')} testID="btn-warning" />
      <Button title="Show Info" onPress={() => showToast('Info!', 'info')} testID="btn-info" />
    </>
  );
};

const Button = ({ title, onPress, testID }: { title: string; onPress: () => void; testID: string }) => (
  <TouchableOpacity onPress={onPress} testID={testID}>
    <Text>{title}</Text>
  </TouchableOpacity>
);

describe('Toast', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('provides toast context', () => {
    const { getByTestId } = render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );
    expect(getByTestId('btn-success')).toBeTruthy();
    expect(getByTestId('btn-error')).toBeTruthy();
  });

  it('shows success toast', async () => {
    const { getByTestId, getByText } = render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    fireEvent.press(getByTestId('btn-success'));

    await waitFor(() => {
      expect(getByText('Success!')).toBeTruthy();
    });
  });

  it('shows error toast', async () => {
    const { getByTestId, getByText } = render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    fireEvent.press(getByTestId('btn-error'));

    await waitFor(() => {
      expect(getByText('Error!')).toBeTruthy();
    });
  });

  it('shows warning toast', async () => {
    const { getByTestId, getByText } = render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    fireEvent.press(getByTestId('btn-warning'));

    await waitFor(() => {
      expect(getByText('Warning!')).toBeTruthy();
    });
  });

  it('shows info toast', async () => {
    const { getByTestId, getByText } = render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    fireEvent.press(getByTestId('btn-info'));

    await waitFor(() => {
      expect(getByText('Info!')).toBeTruthy();
    });
  });

  it('throws error when used outside provider', () => {
    const TestWithoutProvider = () => {
      useToast();
      return null;
    };

    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      render(<TestWithoutProvider />);
    }).toThrow('useToast must be used within a ToastProvider');

    consoleError.mockRestore();
  });
});

import { fireEvent, TouchableOpacity, Text } from 'react-native';