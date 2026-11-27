// Input Component - Text input with label, error, helper text

import React, { forwardRef } from 'react';
import {
  TextInput,
  Text,
  View,
  StyleSheet,
  ViewStyle,
  TextStyle,
  TextInputProps,
} from 'react-native';
import { useThemeValue, semanticColors, borderRadius } from '../../theme';

interface InputProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  testID?: string;
  placeholderTextColor?: string;
}

const Input = forwardRef<TextInput, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      containerStyle,
      inputStyle,
      labelStyle,
      testID,
      placeholderTextColor,
      ...props
    },
    ref
  ) => {
    const theme = useThemeValue();
    const colors = semanticColors;
    const hasError = !!error;
    const borderColor = hasError
      ? colors.error(theme)
      : props.editable === false
      ? colors.borderLight(theme)
      : colors.border(theme);

    return (
      <View style={[styles.container, containerStyle]} testID={testID ? `${testID}-container` : undefined}>
        {label && (
          <Text
            style={[
              styles.label,
              { color: hasError ? colors.error(theme) : colors.textSecondary(theme) },
              labelStyle,
            ]}
          >
            {label}
          </Text>
        )}
        <View style={[styles.inputWrapper, { borderColor }]}>
          {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}
          <TextInput
            ref={ref as any}
            placeholderTextColor={placeholderTextColor ?? colors.textTertiary(theme)}
            style={[
              styles.input,
              {
                color: colors.textPrimary(theme),
                backgroundColor: props.editable === false ? colors.surfaceVariant(theme) : colors.surface(theme),
              },
              inputStyle,
            ]}
            {...props}
            testID={testID}
          />
          {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
        </View>
        {(error || helperText) && (
          <Text
            style={[
              styles.helperText,
              { color: hasError ? colors.error(theme) : colors.textTertiary(theme) },
            ]}
            testID={testID ? `${testID}-helper` : undefined}
          >
            {error ?? helperText}
          </Text>
        )}
      </View>
    );
  }
);

Input.displayName = 'Input';

const styles = StyleSheet.create({
  container: {
    gap: 6,
    width: '100%',
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 50,
  },
  iconLeft: {
    paddingLeft: 12,
  },
  iconRight: {
    paddingRight: 12,
  },
  helperText: {
    fontSize: 12,
    lineHeight: 16,
  },
});

export default Input;