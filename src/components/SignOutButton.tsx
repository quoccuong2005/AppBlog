import React from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { useSubmission } from '../hooks/useSubmission';
import { colors, spacing } from '../theme';
import { Notice } from './ui';

/** Red "Đăng xuất" row with a confirmation alert. */
export function SignOutButton() {
  const { signOut } = useAuth();
  const submission = useSubmission();

  function confirmSignOut() {
    Alert.alert('Đăng xuất khỏi Blog?', undefined, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: () => submission.submit(signOut),
      },
    ]);
  }

  return (
    <>
      {submission.error ? <Notice message={submission.error} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đăng xuất"
        accessibilityState={{ disabled: submission.busy }}
        disabled={submission.busy}
        onPress={confirmSignOut}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.pressed,
          submission.busy && styles.dimmed,
        ]}
      >
        <Text style={styles.label}>Đăng xuất</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  // A flat red row, full width, under the last settings section.
  button: {
    minHeight: 54,
    marginHorizontal: -spacing.gutter,
    paddingHorizontal: spacing.gutter,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: '#F2F2F7' },
  label: { fontSize: 17, color: colors.danger },
  dimmed: { opacity: 0.45 },
});
