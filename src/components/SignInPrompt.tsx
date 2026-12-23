import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Icon, type IconName } from '../design/Icon';
import { HEADING_FONT_SCALE } from '../design/tokens';
import type { RootStackParams } from '../navigation/types';
import { AuthButton } from '../screens/auth/AuthFrame';
import { colors } from '../theme';
import { Screen } from './ui';

export interface SignInPromptCopy {
  /** Large title of the tab the guest opened. */
  title: string;
  icon: IconName;
  heading: string;
  detail: string;
}

/**
 * What a guest sees on a tab that needs an account (Viết bài, Thông báo,
 * Cá nhân): a centred note, a black "Đăng nhập" and an outlined
 * "Tạo tài khoản mới", like the sign-in sheet in the mockups.
 */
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
      <View style={styles.body}>
        <View style={styles.mark}>
          <Icon name={icon} size={26} color={colors.ink} />
        </View>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={HEADING_FONT_SCALE}
          style={styles.heading}
        >
          {heading}
        </Text>
        <Text style={styles.detail}>{detail}</Text>
        <View style={styles.actions}>
          <AuthButton
            label="Đăng nhập"
            onPress={() =>
              navigation.navigate('Auth', { screen: 'Login', params: {} })
            }
          />
          <AuthButton
            label="Tạo tài khoản mới"
            outline
            onPress={() => navigation.navigate('Auth', { screen: 'Register' })}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 24,
    paddingBottom: 48,
  },
  mark: {
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    textAlign: 'center',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: colors.ink,
  },
  detail: {
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 21,
    color: colors.muted,
  },
  actions: { gap: 12, marginTop: 6 },
});
