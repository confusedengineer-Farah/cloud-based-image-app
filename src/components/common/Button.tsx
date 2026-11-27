// Button Component - Primary, Secondary, Outline, Ghost variants

import React, { forwardRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  TouchableOpacityProps,
} from 'react-native';
import { useThemeValue, semanticColors, borderRadius } from '../../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<TouchableOpacityProps, 'onPress' | 'style' | 'disabled'> {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  testID?: string;
}

const variantStyles = (theme: ReturnType<typeof useThemeValue>, variant: ButtonVariant) => {
  const colors = semanticColors;
  const base = {
    borderWidth: 0,
    borderColor: 'transparent',
  };

  switch (variant) {
    case 'primary':
      return {
        ...base,
        backgroundColor: colors.primary(theme),
      };
    case 'secondary':
      return {
        ...base,
        backgroundColor: colors.surfaceVariant(theme),
      };
    case 'outline':
      return {
        ...base,
        backgroundColor: 'transparent',
        borderWidth: 1.5,
        borderColor: colors.primary(theme),
      };
    case 'ghost':
      return {
        ...base,
        backgroundColor: 'transparent',
      };
    case 'danger':
      return {
        ...base,
        backgroundColor: colors.error(theme),
      };
    default:
      return base;
  }
};

const variantTextColors = (theme: ReturnType<typeof useThemeValue>, variant: ButtonVariant) => {
  const colors = semanticColors;
  switch (variant) {
    case 'primary':
    case 'danger':
      return colors.textInverse(theme);
    case 'secondary':
      return colors.textPrimary(theme);
    case 'outline':
    case 'ghost':
      return colors.primary(theme);
    default:
      return colors.textPrimary(theme);
  }
};

const sizeStyles = (size: ButtonSize, theme: ReturnType<typeof useThemeValue>) => {
  const spacing = theme.spacing;
  const typography = theme.typography;

  switch (size) {
    case 'sm':
      return {
        paddingVertical: spacing.buttonPaddingVertical - 4,
        paddingHorizontal: spacing.buttonPaddingHorizontal - 8,
        borderRadius: borderRadius.md,
        ...typography.styles.button,
        fontSize: 13,
      };
    case 'lg':
      return {
        paddingVertical: spacing.buttonPaddingVertical + 4,
        paddingHorizontal: spacing.buttonPaddingHorizontal + 8,
        borderRadius: borderRadius.lg,
        ...typography.styles.button,
        fontSize: 17,
      };
    case 'md':
    default:
      return {
        paddingVertical: spacing.buttonPaddingVertical,
        paddingHorizontal: spacing.buttonPaddingHorizontal,
        borderRadius: borderRadius.md,
        ...typography.styles.button,
      };
  }
};

const Button = forwardRef<TouchableOpacity, ButtonProps>(
  (
    {
      title,
      onPress,
      variant = 'primary',
      size = 'md',
      disabled = false,
      loading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      style,
      textStyle,
      testID,
    },
    ref
  ) => {
    const theme = useThemeValue();
    const colors = semanticColors;
    const isDisabled = disabled || loading;

    const containerStyle = [
      styles.container,
      sizeStyles(size, theme),
      variantStyles(theme, variant),
      fullWidth && styles.fullWidth,
      isDisabled && styles.disabled,
      style,
    ];

    const textColor = variantTextColors(theme, variant);
    const textStyles = [
      styles.text,
      { color: isDisabled ? colors.textTertiary(theme) : textColor },
      textStyle,
    ];

    return (
      <TouchableOpacity
        ref={ref as any}
        style={containerStyle}
        onPress={isDisabled ? undefined : onPress}
        activeOpacity={isDisabled ? 1 : 0.85}
        disabled={isDisabled}
        testID={testID}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={textColor}
            style={styles.spinner}
          />
        ) : (
          <>
            {leftIcon && <>{leftIcon}</>}
            <Text style={textStyles} numberOfLines={1}>
              {title}
            </Text>
            {rightIcon && <>{rightIcon}</>}
          </>
        )}
      </TouchableOpacity>
    );
  }
);

Button.displayName = 'Button';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44, // Minimum touch target
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    textAlign: 'center',
  },
  spinner: {
    // Centered by container
  },
});

export default Button;