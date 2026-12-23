import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { IconName } from '../design/Icon';
import { space } from '../design/tokens';
import type { RootStackParams } from '../navigation/types';
import { Button, EmptyState, Screen, TextButton } from './ui';

export interface SignInPromptCopy {
  /** Large title of the tab the guest opened. */
  title: string;
  icon: IconName;
  heading: string;
  detail: string;
}

/** What a guest sees on a tab that needs an account (Viết bài, Thông báo, Cá nhân). */
export function SignInPrompt({
  title,
  icon,
  heading,
  detail,
}: SignInPromptCopy) {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();
  return (
    <Screen title={title}>
      <EmptyState
        icon={icon}
        title={heading}
        detail={detail}
        action={
          <View style={styles.actions}>
            <Button
              label="Đăng nhập"
              icon="log-in"
              onPress={() =>
                navigation.navigate('Auth', { screen: 'Login', params: {} })
              }
            />
            <View style={styles.secondary}>
              <TextButton
                label="Tạo tài khoản mới"
                onPress={() =>
                  navigation.navigate('Auth', { screen: 'Register' })
                }
              />
            </View>
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: 'center', gap: space.sm, alignSelf: 'stretch' },
  // TextButton hugs the left edge; this wrapper centres it under the button.
  secondary: { alignSelf: 'center' },
});
