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
  shared,
} from '../../components/ui';
import type { RootStackParams } from '../../navigation/types';
import { colors, type } from '../../theme';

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
    <Screen title="Hồ sơ tác giả" back={navigation.goBack} bottom>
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
              <View style={styles.avatarRing}>
                <Avatar
                  name={state.profile.name}
                  uri={state.profile.avatar}
                  size={84}
                />
              </View>
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={1.4}
                style={[type.heading, styles.name]}
              >
                {state.profile.name}
              </Text>
            </View>
            <View style={[shared.card, styles.bio]}>
              <Text accessibilityRole="header" style={type.title}>
                Giới thiệu
              </Text>
              <Text style={state.profile.bio ? type.body : type.muted}>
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
  identity: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    gap: 12,
    borderRadius: 20,
    backgroundColor: colors.violetWash,
  },
  avatarRing: {
    borderRadius: 48,
    padding: 4,
    backgroundColor: colors.surface,
  },
  name: { textAlign: 'center' },
  bio: { gap: 8 },
});
