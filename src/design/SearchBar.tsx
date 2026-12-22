// Search field: pill-shaped, 44-pt tall, leading magnifier, native clear button.
// The visible placeholder is backed by an accessibility label so the field is
// still named when it has text.
import React, { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Icon } from './Icon';
import { ev, space } from './tokens';

export function SearchBar({
  label,
  style,
  ...props
}: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.box, focused && styles.focused]}>
      <Icon name="search" size={18} color={focused ? ev.accent : ev.soft} />
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={ev.soft}
        clearButtonMode="while-editing"
        returnKeyType={props.returnKeyType ?? 'search'}
        autoCapitalize={props.autoCapitalize ?? 'none'}
        autoCorrect={props.autoCorrect ?? false}
        onFocus={event => {
          setFocused(true);
          props.onFocus?.(event);
        }}
        onBlur={event => {
          setFocused(false);
          props.onBlur?.(event);
        }}
        style={[styles.input, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingLeft: space.sm,
    paddingRight: space.xxs,
    borderRadius: 10,
    backgroundColor: '#EEEEF0',
  },
  focused: {},
  input: {
    flex: 1,
    minHeight: 40,
    fontSize: 17,
    color: ev.ink,
    paddingVertical: 8,
  },
});
