// [TV2] Bottom sheet nhập lý do: Báo cáo bài viết (user) và Từ chối bài (admin).
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../../api/client';
import { elevation, ev, radius, space, text } from '../../design/tokens';
import { useReducedMotion } from '../../design/useReducedMotion';
import { Button, Field, Icon, Notice } from '../ui';

export function ReasonSheet({
  visible,
  title,
  description,
  presets = [],
  confirmLabel = 'Gửi',
  onCancel,
  onSubmit,
}: {
  visible: boolean;
  title: string;
  description?: string;
  presets?: string[];
  confirmLabel?: string;
  onCancel: () => void;
  /** Ném lỗi để giữ sheet mở và hiện thông báo. */
  onSubmit: (reason: string) => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setReason('');
      setBusy(false);
      setError('');
    }
  }, [visible]);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await onSubmit(reason.trim());
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? 'fade' : 'slide'}
      onRequestClose={onCancel}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          accessibilityLabel="Đóng"
          style={styles.backdrop}
          onPress={busy ? undefined : onCancel}
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) }]}
        >
          <View style={styles.handle} />
          <Text accessibilityRole="header" style={text.headline}>
            {title}
          </Text>
          {description && <Text style={styles.description}>{description}</Text>}
          {presets.length > 0 && (
            <View style={styles.presets}>
              {presets.map(preset => {
                const active = reason === preset;
                return (
                  <Pressable
                    key={preset}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setReason(preset)}
                    style={({ pressed }) => [
                      styles.preset,
                      active && styles.presetActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    {active && (
                      <Icon name="check" size={14} color={ev.onSelected} />
                    )}
                    <Text
                      style={[
                        styles.presetText,
                        active && styles.presetTextActive,
                      ]}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          <Field
            label="Lý do"
            placeholder="Nhập lý do..."
            value={reason}
            onChangeText={setReason}
            multiline
            maxLength={500}
            editable={!busy}
          />
          {error && <Notice message={error} />}
          <View style={styles.actions}>
            <View style={styles.flex}>
              <Button
                label="Hủy"
                variant="secondary"
                onPress={onCancel}
                disabled={busy}
              />
            </View>
            <View style={styles.flex}>
              <Button
                label={confirmLabel}
                variant="danger"
                onPress={submit}
                busy={busy}
                disabled={!reason.trim()}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: ev.scrim },
  sheet: {
    ...StyleSheet.flatten(elevation.sheet),
    backgroundColor: ev.surface,
    borderTopLeftRadius: radius.lg + 4,
    borderTopRightRadius: radius.lg + 4,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    gap: space.md,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: ev.handle,
  },
  description: { ...StyleSheet.flatten(text.body), color: ev.muted },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  preset: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: ev.controlBorder,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
  },
  presetActive: { borderColor: ev.accent, backgroundColor: ev.accent },
  pressed: { opacity: 0.7 },
  presetText: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
    color: ev.ink,
  },
  presetTextActive: { color: ev.onSelected },
  actions: { flexDirection: 'row', gap: space.sm },
});
