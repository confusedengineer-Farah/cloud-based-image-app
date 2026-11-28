// Input Component Tests

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Input } from '../Input';

// Mock theme
jest.mock('@/theme', () => ({
  useThemeValue: () => ({
    mode: 'light',
    colors: {
      primary: '#C47A5C',
      textPrimary: '#1A1A1A',
      textSecondary: '#5A5653',
      textTertiary: '#9A9693',
      background: '#FAF9F7',
      surface: '#FFFFFF',
      border: '#E8E5E1',
      error: '#B85C5C',
      success: '#6B8E5C',
    },
  }),
  semanticColors: {
    primary: (theme: any) => theme.colors.primary,
    textPrimary: (theme: any) => theme.colors.textPrimary,
    textSecondary: (theme: any) => theme.colors.textSecondary,
    textTertiary: (theme: any) => theme.colors.textTertiary,
    error: (theme: any) => theme.colors.error,
  },
  borderRadius: { md: 12 },
  Spacing: { xs: 4, sm: 8, md: 16 },
}));

describe('Input', () => {
  const onChangeText = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with label', () => {
    const { getByText } = render(<Input label="Email" onChangeText={onChangeText} />);
    expect(getByText('Email')).toBeTruthy();
  });

  it('renders placeholder', () => {
    const { getByPlaceholderText } = render(<Input placeholder="Enter email" onChangeText={onChangeText} />);
    expect(getByPlaceholderText('Enter email')).toBeTruthy();
  });

  it('calls onChangeText when text changes', () => {
    const { getByPlaceholderText } = render(<Input placeholder="Enter email" onChangeText={onChangeText} />);
    fireEvent.changeText(getByPlaceholderText('Enter email'), 'test@example.com');
    expect(onChangeText).toHaveBeenCalledWith('test@example.com');
  });

  it('shows error message when error prop is provided', () => {
    const { getByText } = render(<Input label="Email" error="Invalid email" onChangeText={onChangeText} />);
    expect(getByText('Invalid email')).toBeTruthy();
  });

  it('shows helper text when helperText prop is provided', () => {
    const { getByText } = render(<Input label="Password" helperText="At least 8 characters" onChangeText={onChangeText} />);
    expect(getByText('At least 8 characters')).toBeTruthy();
  });

  it('renders leftIcon when provided', () => {
    const { getByTestId } = render(
      <Input
        label="Email"
        leftIcon={<Text testID="icon">📧</Text>}
        onChangeText={onChangeText}
      />
    );
    expect(getByTestId('icon')).toBeTruthy();
  });

  it('renders rightIcon when provided', () => {
    const { getByTestId } = render(
      <Input
        label="Password"
        rightIcon={<Text testID="icon">👁</Text>}
        onChangeText={onChangeText}
      />
    );
    expect(getByTestId('icon')).toBeTruthy();
  });

  it('handles secureTextEntry', () => {
    const { getByPlaceholderText } = render(
      <Input placeholder="Password" secureTextEntry onChangeText={onChangeText} />
    );
    const input = getByPlaceholderText('Password');
    expect(input.props.secureTextEntry).toBe(true);
  });

  it('handles multiline', () => {
    const { getByPlaceholderText } = render(
      <Input placeholder="Description" multiline numberOfLines={3} onChangeText={onChangeText} />
    );
    const input = getByPlaceholderText('Description');
    expect(input.props.multiline).toBe(true);
    expect(input.props.numberOfLines).toBe(3);
  });

  it('handles maxLength', () => {
    const { getByPlaceholderText } = render(
      <Input placeholder="Name" maxLength={50} onChangeText={onChangeText} />
    );
    const input = getByPlaceholderText('Name');
    expect(input.props.maxLength).toBe(50);
  });

  it('handles keyboardType', () => {
    const { getByPlaceholderText } = render(
      <Input placeholder="Email" keyboardType="email-address" onChangeText={onChangeText} />
    );
    const input = getByPlaceholderText('Email');
    expect(input.props.keyboardType).toBe('email-address');
  });

  it('handles autoCapitalize', () => {
    const { getByPlaceholderText } = render(
      <Input placeholder="Name" autoCapitalize="words" onChangeText={onChangeText} />
    );
    const input = getByPlaceholderText('Name');
    expect(input.props.autoCapitalize).toBe('words');
  });
});