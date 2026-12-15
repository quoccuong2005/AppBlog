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
import { colors, type } from '../../theme';
import { Button, Field, Notice } from '../ui';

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
      animationType="slide"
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
          <Text accessibilityRole="header" style={type.heading}>
            {title}
          </Text>
          {description && <Text style={type.muted}>{description}</Text>}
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
                    style={[styles.preset, active && styles.presetActive]}
                  >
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
  backdrop: { flex: 1, backgroundColor: 'rgba(29, 19, 55, 0.45)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 22,
    paddingTop: 12,
    gap: 14,
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.line,
  },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preset: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  presetActive: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerBg,
  },
  presetText: { fontSize: 13, color: colors.ink },
  presetTextActive: { color: colors.danger, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 12 },
});
