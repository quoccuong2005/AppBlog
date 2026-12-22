import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ev, radius, space, text } from '../../design/tokens';
import { Button, Icon, TextButton } from '../ui';

export const COMMENT_MAX_LENGTH = 2000; // Client guard; Production limit is not documented.

export function CommentComposer({
  value,
  onChange,
  onSubmit,
  onCancel,
  target,
  busy,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  target: string | null;
  busy: boolean;
  disabled: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const nearLimit = value.length > COMMENT_MAX_LENGTH * 0.9;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.wrap}
    >
      {target && (
        <View style={styles.target}>
          <Icon
            name={target.startsWith('Đang sửa') ? 'edit-2' : 'corner-up-left'}
            size={14}
            color={ev.accentDark}
          />
          <Text style={styles.targetText} numberOfLines={1}>
            {target}
          </Text>
          <TextButton label="Hủy" tone="muted" onPress={onCancel} />
        </View>
      )}
      <TextInput
        accessibilityLabel="Nội dung bình luận"
        multiline
        placeholder="Viết bình luận..."
        placeholderTextColor={ev.soft}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        maxLength={COMMENT_MAX_LENGTH}
        editable={!busy && !disabled}
        style={[styles.input, focused && styles.inputFocused]}
      />
      <View style={styles.actions}>
        <Text
          style={[styles.count, nearLimit && styles.countWarn]}
          accessibilityLabel={`${value.length} trên ${COMMENT_MAX_LENGTH} ký tự`}
        >
          {value.length}/{COMMENT_MAX_LENGTH}
        </Text>
        <View style={styles.submit}>
          <Button
            label="Gửi bình luận"
            icon="send"
            onPress={onSubmit}
            busy={busy}
            disabled={
              disabled || !value.trim() || value.length > COMMENT_MAX_LENGTH
            }
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs, marginTop: space.xs },
  target: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingLeft: space.sm,
    paddingRight: space.xs,
    borderRadius: radius.md,
    backgroundColor: ev.violetWash,
  },
  targetText: {
    ...StyleSheet.flatten(text.label),
    flex: 1,
    color: ev.accentDark,
  },
  input: {
    minHeight: 96,
    maxHeight: 220,
    textAlignVertical: 'top',
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    paddingBottom: space.sm,
    fontSize: 16,
    lineHeight: 22,
    color: ev.ink,
    borderWidth: 1.5,
    borderColor: ev.controlBorder,
    borderRadius: radius.md,
    backgroundColor: ev.surface,
  },
  inputFocused: { borderColor: ev.accent },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  count: { ...StyleSheet.flatten(text.mono) },
  countWarn: { color: ev.amber },
  submit: { minWidth: 168 },
});
