import React, { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewProps,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@react-native-vector-icons/feather/static';
import { colors, spacing, type } from '../theme';

export type IconName = ComponentProps<typeof Feather>['name'];

export function Icon({
  name,
  size = 20,
  color = colors.accent,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return <Feather name={name} size={size} color={color} accessible={false} />;
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  busy = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'danger' | 'light';
  busy?: boolean;
  disabled?: boolean;
}) {
  const color =
    variant === 'primary'
      ? colors.surface
      : variant === 'danger'
      ? colors.danger
      : colors.accentDark;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: disabled || busy }}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        (pressed || disabled) && styles.dim,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon && <Icon name={icon} size={18} color={color} />}
          <Text style={[styles.buttonLabel, { color }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function TextButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.textButton,
        (pressed || disabled) && styles.dim,
      ]}
    >
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  label,
  name,
  onPress,
}: {
  label: string;
  name: IconName;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && styles.dim]}
    >
      <Icon name={name} color={colors.ink} size={21} />
    </Pressable>
  );
}

export function Brand() {
  return (
    <View style={styles.brand} accessibilityLabel="Blog">
      <Image
        accessible={false}
        source={require('../assets/devlog-icon.png')}
        style={styles.brandMark}
      />
      <Text style={styles.wordmark}>Blog</Text>
    </View>
  );
}

export function Field({
  label,
  icon,
  password,
  multiline,
  ...props
}: TextInputProps & {
  label: string;
  icon?: IconName;
  password?: boolean;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={type.label}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          focused && styles.focused,
          multiline && styles.multiline,
        ]}
      >
        {icon && (
          <Icon
            name={icon}
            color={focused ? colors.accent : colors.soft}
            size={18}
          />
        )}
        <TextInput
          {...props}
          accessibilityLabel={label}
          placeholderTextColor={colors.soft}
          secureTextEntry={password && !showPassword}
          multiline={multiline}
          onFocus={event => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[
            styles.input,
            multiline && styles.multilineInput,
            props.style,
          ]}
        />
        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            onPress={() => setShowPassword(value => !value)}
            style={styles.eye}
          >
            <Icon
              name={showPassword ? 'eye-off' : 'eye'}
              size={19}
              color={colors.muted}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function Notice({
  message,
  tone = 'error',
}: {
  message: string;
  tone?: 'error' | 'success';
}) {
  const color = tone === 'error' ? colors.danger : colors.success;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.notice,
        {
          backgroundColor:
            tone === 'error' ? colors.dangerBg : colors.successBg,
        },
      ]}
    >
      <Icon
        name={tone === 'error' ? 'alert-circle' : 'check-circle'}
        size={17}
        color={color}
      />
      <Text style={[type.muted, styles.grow, { color }]}>{message}</Text>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  detail,
  action,
}: {
  icon: IconName;
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyMark}>
        <Icon name={icon} size={25} />
      </View>
      <Text style={[type.title, styles.center]}>{title}</Text>
      {detail && <Text style={[type.muted, styles.center]}>{detail}</Text>}
      {action}
    </View>
  );
}

export function Screen({
  children,
  title,
  back,
  bottom = false,
}: {
  children: ReactNode;
  title?: string;
  back?: () => void;
  bottom?: boolean;
}) {
  return (
    <SafeAreaView
      edges={
        bottom ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']
      }
      style={styles.screen}
    >
      {title && (
        <View style={styles.topBar}>
          {back && (
            <IconButton label="Quay lại" name="arrow-left" onPress={back} />
          )}
          <Text accessibilityRole="header" style={[type.title, styles.grow]}>
            {title}
          </Text>
        </View>
      )}
      {children}
    </SafeAreaView>
  );
}

export function Content({
  children,
  keyboard = false,
  ...props
}: ScrollViewProps & { keyboard?: boolean }) {
  const scroll = (
    <ScrollView
      {...props}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, props.contentContainerStyle]}
    >
      {children}
    </ScrollView>
  );
  return keyboard ? (
    <KeyboardAvoidingView
      style={styles.grow}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {scroll}
    </KeyboardAvoidingView>
  ) : (
    scroll
  );
}

export function Avatar({
  name,
  uri,
  size = 47,
}: {
  name: string;
  uri?: string | null;
  size?: number;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const initials = name
    .trim()
    .split(/\s+/u)
    .slice(-2)
    .map(part => Array.from(part)[0])
    .join('')
    .toLocaleUpperCase('vi');
  const sizeStyle = { width: size, height: size, borderRadius: size / 2 };
  if (
    uri &&
    /^(https:\/\/|data:image\/(jpeg|png|webp);base64,)/i.test(uri) &&
    uri !== failedImage
  ) {
    return (
      <Image
        source={{ uri }}
        onError={() => setFailedImage(uri)}
        style={{ ...sizeStyle, backgroundColor: colors.lavender }}
        accessible={false}
      />
    );
  }
  return (
    <View style={[styles.avatar, styles.avatarFallback, sizeStyle]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.33 }]}>
        {initials || '?'}
      </Text>
    </View>
  );
}

export const shared = StyleSheet.create({
  contentWidth: {
    width: '100%',
    maxWidth: spacing.pageMaxWidth,
    alignSelf: 'center',
  },
  horizontal: { paddingHorizontal: spacing.gutter },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
  card: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: 23,
    padding: 16,
  },
  list: { paddingHorizontal: spacing.gutter, paddingBottom: 24, gap: 10 },
});

const styles = StyleSheet.create({
  grow: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    ...shared.contentWidth,
    minHeight: 56,
    paddingHorizontal: spacing.gutter,
    gap: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  content: {
    ...shared.contentWidth,
    paddingHorizontal: spacing.gutter,
    paddingVertical: 16,
    gap: 18,
  },
  button: {
    minHeight: 54,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.lavender },
  danger: { backgroundColor: colors.dangerBg },
  light: {
    minHeight: 46,
    borderRadius: 23,
    paddingVertical: 8,
    backgroundColor: colors.surface,
  },
  dim: { opacity: 0.65 },
  buttonLabel: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    textAlign: 'center',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FBF9FD',
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textButton: {
    minHeight: 44,
    paddingHorizontal: 2,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  link: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.accentDark,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
  },
  brandMark: {
    width: 37,
    height: 37,
    borderRadius: 11,
    backgroundColor: colors.accent,
  },
  wordmark: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.75,
    color: colors.ink,
  },
  field: { gap: 7 },
  inputWrap: {
    minHeight: 52,
    backgroundColor: '#FBF9FD',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 15,
    paddingLeft: 14,
    paddingRight: 6,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  focused: { borderColor: colors.accent, backgroundColor: colors.surface },
  input: {
    flex: 1,
    color: colors.ink,
    fontSize: 15,
    minHeight: 50,
    paddingHorizontal: 0,
    paddingVertical: 10,
  },
  multiline: { alignItems: 'flex-start' },
  multilineInput: {
    minHeight: 95,
    textAlignVertical: 'top',
    paddingTop: 13,
    paddingRight: 8,
  },
  eye: {
    width: 42,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: {
    borderRadius: 13,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
    gap: 10,
  },
  emptyMark: {
    width: 57,
    height: 57,
    borderRadius: 19,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  center: { textAlign: 'center' },
  avatar: { backgroundColor: colors.lavender },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.accentDark, fontWeight: '800' },
});
