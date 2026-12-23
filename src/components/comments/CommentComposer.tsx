import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ev, radius, space } from '../../design/tokens';
import { Avatar, Icon } from '../ui';

export const COMMENT_MAX_LENGTH = 2000; // Client guard; Production limit is not documented.

export type ComposerTarget =
  | { kind: 'reply'; name: string }
  | { kind: 'edit' }
  | null;

export function CommentComposer({
  value,
  onChange,
  onSubmit,
  onCancel,
  target,
  busy,
  disabled,
  viewerName,
  viewerAvatar,
  docked = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  target: ComposerTarget;
  busy: boolean;
  disabled: boolean;
  viewerName: string;
  viewerAvatar?: string | null;
  /**
   * Pinned under the screen: stays mounted, so it takes focus whenever a
   * reply or edit starts; the screen handles the keyboard.
   */
  docked?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const targetKey = target
    ? target.kind === 'edit'
      ? 'edit'
      : `reply:${target.name}`
    : null;
  useEffect(() => {
    if (docked && targetKey) {
      input.current?.focus();
    }
  }, [docked, targetKey]);
  const nearLimit = value.length > COMMENT_MAX_LENGTH * 0.9;
  const hasText = value.trim().length > 0;
  const canSend =
    hasText && !busy && !disabled && value.length <= COMMENT_MAX_LENGTH;
  const placeholder =
    target?.kind === 'reply' ? `Trả lời ${target.name}…` : 'Viết bình luận…';

  const Wrapper = docked ? View : KeyboardAvoidingView;
  return (
    <Wrapper
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.wrap, target && !docked && styles.wrapInline]}
    >
      {target && (
        <View style={styles.target}>
          <Text style={styles.targetText} numberOfLines={1}>
            {target.kind === 'edit' ? (
              'Đang sửa bình luận'
            ) : (
              <>
                {'Đang trả lời '}
                <Text style={styles.targetName}>{target.name}</Text>
              </>
            )}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              target.kind === 'edit' ? 'Hủy sửa bình luận' : 'Hủy trả lời'
            }
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            onPress={onCancel}
          >
            <Text style={styles.cancel}>Hủy</Text>
          </Pressable>
        </View>
      )}
      <View style={styles.row}>
        <Avatar
          name={viewerName}
          uri={viewerAvatar}
          size={target && !docked ? 26 : 32}
        />
        <View
          style={[
            styles.pill,
            docked && styles.pillDocked,
            focused && !docked && styles.pillFocused,
          ]}
        >
          <TextInput
            ref={input}
            accessibilityLabel="Nội dung bình luận"
            multiline
            autoFocus={!docked && target !== null}
            placeholder={placeholder}
            placeholderTextColor={ev.soft}
            value={value}
            onChangeText={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={COMMENT_MAX_LENGTH}
            editable={!busy && !disabled}
            style={[styles.input, docked && styles.inputDocked]}
          />
          {(hasText || busy) && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gửi bình luận"
              accessibilityState={{ busy, disabled: !canSend }}
              disabled={!canSend}
              hitSlop={8}
              onPress={onSubmit}
              style={({ pressed }) => [
                styles.send,
                !canSend && !busy && styles.sendDisabled,
                pressed && styles.sendPressed,
              ]}
            >
              {busy ? (
                <ActivityIndicator size="small" color={ev.onSelected} />
              ) : (
                <Icon name="arrow-up" size={18} color={ev.onSelected} />
              )}
            </Pressable>
          )}
        </View>
      </View>
      {nearLimit && (
        <Text
          style={styles.count}
          accessibilityLabel={`${value.length} trên ${COMMENT_MAX_LENGTH} ký tự`}
        >
          {value.length}/{COMMENT_MAX_LENGTH}
        </Text>
      )}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  wrapInline: { marginTop: space.sm, marginLeft: 44 },
  target: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: 36,
  },
  targetText: { flex: 1, fontSize: 13, lineHeight: 18, color: ev.muted },
  targetName: { fontWeight: '600', color: ev.ink },
  cancel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: ev.accentDark,
  },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xs },
  pill: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: space.md,
    paddingRight: 4,
    paddingVertical: 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: ev.neutralBg,
    backgroundColor: ev.neutralBg,
  },
  pillFocused: { borderColor: ev.accent, backgroundColor: ev.surface },
  // Threads-style pill: grey, fully rounded, no outline.
  pillDocked: {
    borderRadius: 20,
    borderColor: ev.highlight,
    backgroundColor: ev.highlight,
  },
  inputDocked: {
    fontSize: 15,
    lineHeight: 20,
    paddingTop: 6,
    paddingBottom: 6,
  },
  input: {
    flex: 1,
    maxHeight: 160,
    paddingTop: 6,
    paddingBottom: 6,
    fontSize: 16,
    lineHeight: 22,
    color: ev.ink,
  },
  send: {
    width: 32,
    height: 32,
    marginLeft: space.xs,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ev.accent,
  },
  sendDisabled: { opacity: 0.45 },
  sendPressed: { backgroundColor: ev.accentDark },
  count: {
    alignSelf: 'flex-end',
    fontSize: 12,
    lineHeight: 16,
    color: ev.amber,
    fontVariant: ['tabular-nums'],
  },
});
