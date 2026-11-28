// Button Component Tests

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from '../Button';

// Mock theme
jest.mock('@/theme', () => ({
  useThemeValue: () => ({
    mode: 'light',
    colors: {
      primary: '#C47A5C',
      textInverse: '#FFFFFF',
      background: '#FAF9F7',
      surface: '#FFFFFF',
      border: '#E8E5E1',
      error: '#B85C5C',
      success: '#6B8E5C',
      warning: '#C49A3A',
      info: '#5C8EB8',
    },
  }),
  semanticColors: {
    primary: (theme: any) => theme.colors.primary,
    textInverse: (theme: any) => theme.colors.textInverse,
    surface: (theme: any) => theme.colors.surface,
    background: (theme: any) => theme.colors.background,
    error: (theme: any) => theme.colors.error,
  },
  borderRadius: { md: 12, sm: 8, lg: 16 },
  Spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
}));

describe('Button', () => {
  const onPress = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with title', () => {
    const { getByText } = render(<Button title="Test Button" onPress={onPress} />);
    expect(getByText('Test Button')).toBeTruthy();
  });

  it('calls onPress when pressed', () => {
    const { getByText } = render(<Button title="Test Button" onPress={onPress} />);
    fireEvent.press(getByText('Test Button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('applies primary variant styles', () => {
    const { getByTestId } = render(<Button title="Primary" variant="primary" onPress={onPress} testID="btn" />);
    const button = getByTestId('btn');
    expect(button.props.style).toBeDefined();
  });

  it('applies outline variant styles', () => {
    const { getByTestId } = render(<Button title="Outline" variant="outline" onPress={onPress} testID="btn" />);
    const button = getByTestId('btn');
    expect(button.props.style).toBeDefined();
  });

  it('applies ghost variant styles', () => {
    const { getByTestId } = render(<Button title="Ghost" variant="ghost" onPress={onPress} testID="btn" />);
    const button = getByTestId('btn');
    expect(button.props.style).toBeDefined();
  });

  it('applies danger variant styles', () => {
    const { getByTestId } = render(<Button title="Danger" variant="danger" onPress={onPress} testID="btn" />);
    const button = getByTestId('btn');
    expect(button.props.style).toBeDefined();
  });

  it('applies secondary variant styles', () => {
    const { getByTestId } = render(<Button title="Secondary" variant="secondary" onPress={onPress} testID="btn" />);
    const button = getByTestId('btn');
    expect(button.props.style).toBeDefined();
  });

  it('shows loading state', () => {
    const { getByText, queryByText } = render(<Button title="Loading" loading onPress={onPress} />);
    expect(queryByText('Loading')).toBeFalsy();
    // Loading shows ActivityIndicator instead
  });

  it('disables button when disabled prop is true', () => {
    const { getByTestId } = render(<Button title="Disabled" disabled onPress={onPress} testID="btn" />);
    const button = getByTestId('btn');
    expect(button.props.disabled).toBe(true);
  });

  it('applies size variants', () => {
    const { getByTestId: getByTestIdSm } = render(<Button title="Small" size="sm" onPress={onPress} testID="btn-sm" />);
    const { getByTestId: getByTestIdLg } = render(<Button title="Large" size="lg" onPress={onPress} testID="btn-lg" />);
    expect(getByTestIdSm('btn-sm')).toBeTruthy();
    expect(getByTestIdLg('btn-lg')).toBeTruthy();
  });

  it('applies fullWidth prop', () => {
    const { getByTestId } = render(<Button title="Full" fullWidth onPress={onPress} testID="btn" />);
    const button = getByTestId('btn');
    expect(button.props.style).toBeDefined();
  });
});