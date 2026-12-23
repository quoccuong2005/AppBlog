// [TV3] Form field: visible label, required mark, helper text, inline error
// below the input, optional character counter. The border keeps the same width
// in every state, so focus and error never shift the layout.
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { Icon, type IconName } from './Icon';
import { ev, iconSize, radius, space, text } from './tokens';

export type FormFieldProps = TextInputProps & {
  label: string;
  required?: boolean;
  helper?: string;
  error?: string;
  icon?: IconName;
  /** Shows „n/max“ under the field; does not enforce the limit by itself. */
  counterMax?: number;
};

export function FormField({
  label,
  required = false,
  helper,
  error,
  icon,
  counterMax,
  multiline,
  onFocus,
  onBlur,
  style,
  value,
  ...props
}: FormFieldProps) {
  const [focused, setFocused] = useState(false);
  const invalid = Boolean(error);
  const length = typeof value === 'string' ? Array.from(value).length : 0;
  const over = counterMax !== undefined && length > counterMax;
  const borderColor = invalid
    ? ev.danger
    : focused
    ? ev.accent
    : ev.controlBorder;
  return (
    <View style={styles.field}>
      <Text style={text.label}>
        {label}
        {required ? (
          <Text accessibilityLabel="bắt buộc" style={styles.required}>
            {' *'}
          </Text>
        ) : null}
      </Text>
      <View
        style={[
          styles.box,
          multiline && styles.boxMultiline,
          { borderColor },
          focused && styles.boxFocused,
        ]}
      >
        {icon && (
          <Icon
            name={icon}
            size={iconSize.md}
            color={focused ? ev.accent : ev.soft}
          />
        )}
        <TextInput
          {...props}
          value={value}
          multiline={multiline}
          accessibilityLabel={props.accessibilityLabel ?? label}
          accessibilityHint={error ?? helper ?? props.accessibilityHint}
          placeholderTextColor={ev.soft}
          onFocus={event => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, multiline && styles.inputMultiline, style]}
        />
      </View>
      {(invalid || helper || counterMax !== undefined) && (
        <View style={styles.meta}>
          {invalid ? (
            <View style={styles.error}>
              <Icon name="alert-circle" size={iconSize.sm} color={ev.danger} />
              <Text style={[text.caption, styles.errorText]}>{error}</Text>
            </View>
          ) : (
            <Text style={[text.caption, styles.grow]}>{helper ?? ''}</Text>
          )}
          {counterMax !== undefined && (
            <Text
              accessibilityLabel={`${length} trên ${counterMax} ký tự`}
              style={[text.mono, over && styles.over]}
            >
              {length}/{counterMax}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.xs },
  required: { color: ev.danger },
  box: {
    minHeight: 52,
    borderWidth: 1.5,
    borderRadius: radius.md,
    backgroundColor: ev.surface,
    paddingHorizontal: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  boxMultiline: { alignItems: 'flex-start' },
  boxFocused: { backgroundColor: ev.surface },
  input: {
    flex: 1,
    minHeight: 48,
    paddingVertical: space.sm,
    paddingHorizontal: 0,
    fontSize: 16,
    lineHeight: 22,
    color: ev.ink,
  },
  inputMultiline: { minHeight: 140, textAlignVertical: 'top' },
  meta: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  error: {
    flex: 1,
    flexDirection: 'row',
    gap: space.xxs,
    alignItems: 'flex-start',
  },
  errorText: { flex: 1, color: ev.danger },
  grow: { flex: 1 },
  over: { color: ev.danger },
});
