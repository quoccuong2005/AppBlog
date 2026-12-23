import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { errorMessage, statusOf } from '../../api/client';
import { userApi, type PublicProfile } from '../../api/user.api';
import { LoadingRows } from '../../components/LoadingRows';
import {
  Avatar,
  Content,
  EmptyState,
  Screen,
  TextButton,
} from '../../components/ui';
import type { RootStackParams } from '../../navigation/types';
import { colors } from '../../theme';

type ProfileState =
  | { status: 'loading' }
  | { status: 'ready'; profile: PublicProfile }
  | { status: 'error'; message: string };

export function AuthorProfileScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParams, 'AuthorProfile'>) {
  const { userId } = route.params;
  const [state, setState] = useState<ProfileState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });

    async function loadProfile() {
      try {
        const profile = await userApi.getPublicProfile(
          userId,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setState({ status: 'ready', profile });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setState({
            status: 'error',
            message:
              statusOf(error) === 404
                ? 'Không tìm thấy hồ sơ này.'
                : errorMessage(error),
          });
        }
      }
    }

    loadProfile();
    return () => controller.abort();
  }, [userId, attempt]);

  return (
    <Screen back={navigation.goBack} bottom>
      <Content>
        {state.status === 'loading' && <LoadingRows count={2} />}
        {state.status === 'error' && (
          <EmptyState
            icon="user"
            title="Không tải được hồ sơ"
            detail={state.message}
            action={
              <TextButton
                label="Thử lại"
                icon="refresh-cw"
                onPress={() => setAttempt(previous => previous + 1)}
              />
            }
          />
        )}
        {state.status === 'ready' && (
          <>
            <View style={styles.identity}>
              <Text
                accessibilityRole="header"
                accessibilityLabel={`Hồ sơ tác giả ${state.profile.name}`}
                maxFontSizeMultiplier={1.4}
                style={styles.name}
              >
                {state.profile.name}
              </Text>
              <Avatar
                name={state.profile.name}
                uri={state.profile.avatar}
                size={76}
              />
            </View>
            <View style={styles.bio}>
              <Text accessibilityRole="header" style={styles.bioLabel}>
                Giới thiệu
              </Text>
              <Text
                style={[styles.bioText, !state.profile.bio && styles.bioEmpty]}
              >
                {state.profile.bio || 'Chưa có thông tin'}
              </Text>
            </View>
          </>
        )}
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Threads-style identity: name on the left, avatar on the right.
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingTop: 8,
  },
  name: {
    flex: 1,
    fontSize: 26,
    lineHeight: 31,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.ink,
  },
  bio: { gap: 4, marginTop: 14 },
  bioLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.muted,
  },
  bioText: { fontSize: 16, lineHeight: 23, color: colors.ink },
  bioEmpty: { color: '#8E8E93' },
});
