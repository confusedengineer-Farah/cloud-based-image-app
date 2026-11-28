// Avatar Component Tests

import React from 'react';
import { render } from '@testing-library/react-native';
import { Avatar } from '../Avatar';

// Mock theme
jest.mock('@/theme', () => ({
  useThemeValue: () => ({
    mode: 'light',
    colors: {
      primary: '#C47A5C',
      textInverse: '#FFFFFF',
    },
  }),
  semanticColors: {
    primary: (theme: any) => theme.colors.primary,
    textInverse: (theme: any) => theme.colors.textInverse,
  },
}));

describe('Avatar', () => {
  it('renders initials from name', () => {
    const { getByText } = render(<Avatar name="John Doe" />);
    expect(getByText('JD')).toBeTruthy();
  });

  it('renders single name initials', () => {
    const { getByText } = render(<Avatar name="John" />);
    expect(getByText('JO')).toBeTruthy();
  });

  it('renders fallback when no name', () => {
    const { getByText } = render(<Avatar />);
    expect(getByText('?')).toBeTruthy();
  });

  it('renders image when source provided', () => {
    const { getByTestId } = render(<Avatar source={{ uri: 'https://example.com/avatar.jpg' }} testID="avatar" />);
    const image = getByTestId('avatar').querySelector('Image');
    expect(image).toBeTruthy();
  });

  it('applies size variants', () => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
    sizes.forEach(size => {
      const { getByTestId } = render(<Avatar name="Test" size={size} testID="avatar" />);
      expect(getByTestId('avatar')).toBeTruthy();
    });
  });

  it('applies numeric size', () => {
    const { getByTestId } = render(<Avatar name="Test" size={50} testID="avatar" />);
    expect(getByTestId('avatar')).toBeTruthy();
  });

  it('generates consistent color from name', () => {
    const { getByTestId } = render(<Avatar name="Consistent Name" testID="avatar" />);
    const view = getByTestId('avatar');
    expect(view.props.style).toBeDefined();
  });

  it('applies custom style', () => {
    const { getByTestId } = render(<Avatar name="Test" style={{ marginTop: 10 }} testID="avatar" />);
    expect(getByTestId('avatar').props.style).toContainEqual({ marginTop: 10 });
  });

  it('applies testID', () => {
    const { getByTestId } = render(<Avatar name="Test" testID="custom-test-id" />);
    expect(getByTestId('custom-test-id')).toBeTruthy();
  });
});