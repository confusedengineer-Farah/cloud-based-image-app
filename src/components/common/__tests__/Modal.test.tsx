// Modal Component Tests

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Modal } from '../Modal';

// Mock theme
jest.mock('@/theme', () => ({
  useThemeValue: () => ({
    mode: 'light',
    colors: {
      primary: '#C47A5C',
      textPrimary: '#1A1A1A',
      textSecondary: '#5A5653',
      textTertiary: '#9A9693',
      surface: '#FFFFFF',
      background: '#FAF9F7',
      overlay: 'rgba(26, 26, 26, 0.5)',
    },
  }),
  semanticColors: {
    primary: (theme: any) => theme.colors.primary,
    textPrimary: (theme: any) => theme.colors.textPrimary,
    textSecondary: (theme: any) => theme.colors.textSecondary,
    textTertiary: (theme: any) => theme.colors.textTertiary,
    surface: (theme: any) => theme.colors.surface,
    overlay: (theme: any) => theme.colors.overlay,
  },
  borderRadius: { lg: 16 },
  Spacing: { xs: 4, sm: 8, md: 16, lg: 24 },
}));

describe('Modal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders children when visible', () => {
    const { getByText } = render(
      <Modal visible={true} onClose={jest.fn()} title="Test Modal">
        <Text>Modal Content</Text>
      </Modal>
    );
    expect(getByText('Modal Content')).toBeTruthy();
  });

  it('does not render when not visible', () => {
    const { queryByText } = render(
      <Modal visible={false} onClose={jest.fn()} title="Test Modal">
        <Text>Modal Content</Text>
      </Modal>
    );
    expect(queryByText('Modal Content')).toBeFalsy();
  });

  it('shows title when provided', () => {
    const { getByText } = render(
      <Modal visible={true} onClose={jest.fn()} title="Test Modal">
        <Text>Content</Text>
      </Modal>
    );
    expect(getByText('Test Modal')).toBeTruthy();
  });

  it('shows close button by default', () => {
    const { getByText } = render(
      <Modal visible={true} onClose={jest.fn()} title="Test Modal">
        <Text>Content</Text>
      </Modal>
    );
    expect(getByText('✕')).toBeTruthy();
  });

  it('hides close button when showCloseButton is false', () => {
    const { queryByText } = render(
      <Modal visible={true} onClose={jest.fn()} title="Test Modal" showCloseButton={false}>
        <Text>Content</Text>
      </Modal>
    );
    expect(queryByText('✕')).toBeFalsy();
  });

  it('calls onClose when close button pressed', () => {
    const onClose = jest.fn();
    const { getByText } = render(
      <Modal visible={true} onClose={onClose} title="Test Modal">
        <Text>Content</Text>
      </Modal>
    );
    fireEvent.press(getByText('✕'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when overlay pressed (default)', () => {
    const onClose = jest.fn();
    const { getByTestId } = render(
      <Modal visible={true} onClose={onClose} title="Test Modal">
        <Text>Content</Text>
      </Modal>
    );
    // The overlay is the first TouchableOpacity
    fireEvent.press(getByTestId('modal-overlay'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not close on overlay press when closeOnOverlayPress is false', () => {
    const onClose = jest.fn();
    const { getByTestId } = render(
      <Modal visible={true} onClose={onClose} title="Test Modal" closeOnOverlayPress={false}>
        <Text>Content</Text>
      </Modal>
    );
    fireEvent.press(getByTestId('modal-overlay'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('applies size variants', () => {
    const { getByTestId } = render(
      <Modal visible={true} onClose={jest.fn()} title="Small" size="sm">
        <Text>Content</Text>
      </Modal>
    );
    expect(getByTestId('modal-container')).toBeTruthy();
  });

  it('renders different sizes', () => {
    const sizes = ['sm', 'md', 'lg', 'full'] as const;
    sizes.forEach(size => {
      const { getByTestId } = render(
        <Modal visible={true} onClose={jest.fn()} title={size} size={size}>
          <Text>Content</Text>
        </Modal>
      );
      expect(getByTestId('modal-container')).toBeTruthy();
    });
  });
});

import { Text } from 'react-native';