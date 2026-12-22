import React from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { useSubmission } from '../hooks/useSubmission';
import { colors } from '../theme';
import { Notice } from './ui';

/** Red, standalone "Đăng xuất" row with a confirmation alert. */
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
  button: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  pressed: { backgroundColor: '#E5E5EA' },
  label: { fontSize: 17, color: colors.danger },
  dimmed: { opacity: 0.45 },
});
