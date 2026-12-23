// Authentication shell (Threads-style, monochrome): a plain white page with a
// close or back control at the top left, then either the "AppBlog" mark (sign
// in) or a large left-aligned title, one line of guidance and the form. Fields
// are grey filled boxes with the label inside; the main action is a black
// button and the rest are text links. `footer` sits at the bottom of the page.
import React, { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconButton, shared } from '../../components/ui';
import { Icon } from '../../design/Icon';
import { FadeIn } from '../../design/Motion';
import {
  COMPACT_FONT_SCALE,
  HEADING_FONT_SCALE,
  space,
} from '../../design/tokens';
import { colors } from '../../theme';

const FILL = '#F2F2F7';
const OUTLINE = '#D1D1D6';
const GUTTER = 24;

export function AuthFrame({
  children,
  title,
  detail,
  back,
  cover = false,
  onClose,
  footer,
}: {
  children: ReactNode;
  title: string;
  detail: ReactNode;
  back?: () => void;
  /** Sign-in: the app mark leads; the title stays as the spoken heading. */
  cover?: boolean;
  /** Shown when sign-in was opened over the app: close and keep browsing. */
  onClose?: () => void;
  /** Pinned under the form, at the bottom of the page. */
  footer?: ReactNode;
}) {
  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={styles.screen}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.grow}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          <View style={styles.bar}>
            {onClose ? (
              <IconButton name="x" label="Đóng" onPress={onClose} />
            ) : back ? (
              <IconButton name="chevron-left" label="Quay lại" onPress={back} />
            ) : null}
          </View>
          <FadeIn style={styles.body}>
            {cover ? (
              <View style={styles.cover}>
                <Text
                  accessibilityRole="header"
                  accessibilityLabel={title}
                  maxFontSizeMultiplier={HEADING_FONT_SCALE}
                  style={styles.brand}
                >
                  AppBlog
                </Text>
                <Text
                  maxFontSizeMultiplier={HEADING_FONT_SCALE}
                  style={styles.coverDetail}
                >
                  {detail}
                </Text>
              </View>
            ) : (
              <View style={styles.heading}>
                <Text
                  accessibilityRole="header"
                  maxFontSizeMultiplier={HEADING_FONT_SCALE}
                  style={styles.title}
                >
                  {title}
                </Text>
                <Text style={styles.detail}>{detail}</Text>
              </View>
            )}
            <View style={styles.form}>{children}</View>
          </FadeIn>
          {footer ? (
            <View style={[styles.body, styles.footer]}>{footer}</View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Grey filled field with its label inside, as in the sign-in mockups. */
export function AuthField({
  label,
  password = false,
  style,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { label: string; password?: boolean }) {
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <View
      style={[
        styles.field,
        focused && styles.fieldFocused,
        props.editable === false && styles.fieldReadOnly,
      ]}
    >
      <View style={styles.grow}>
        <Text
          maxFontSizeMultiplier={COMPACT_FONT_SCALE}
          style={styles.fieldLabel}
          accessible={false}
        >
          {label}
        </Text>
        <TextInput
          {...props}
          accessibilityLabel={label}
          placeholderTextColor="#8E8E93"
          secureTextEntry={password && !shown}
          onFocus={event => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.fieldInput, style]}
        />
      </View>
      {password && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          onPress={() => setShown(value => !value)}
          hitSlop={6}
          style={styles.eye}
        >
          <Icon
            name={shown ? 'eye-off' : 'eye'}
            size={19}
            color={colors.muted}
          />
        </Pressable>
      )}
    </View>
  );
}

/** Full-width action: black for the main step, outlined for an alternative. */
export function AuthButton({
  label,
  onPress,
  busy = false,
  disabled = false,
  outline = false,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  outline?: boolean;
}) {
  const inactive = busy || disabled;
  const fg = outline ? colors.ink : colors.surface;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        outline ? styles.buttonOutline : styles.buttonFilled,
        (pressed || (disabled && !busy)) && styles.dim,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : null}
      <Text
        maxFontSizeMultiplier={COMPACT_FONT_SCALE}
        style={[styles.buttonLabel, { color: fg }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Centred text link for secondary steps ("Quên mật khẩu?", "Gửi lại mã"). */
export function AuthLink({
  label,
  onPress,
  disabled = false,
  muted = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  muted?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ left: 8, right: 8 }}
      style={({ pressed }) => [
        styles.link,
        (pressed || disabled) && styles.dim,
      ]}
    >
      <Text
        maxFontSizeMultiplier={COMPACT_FONT_SCALE}
        style={[styles.linkText, muted && styles.linkMuted]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  grow: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: space.xl },
  bar: {
    ...shared.contentWidth,
    maxWidth: 520,
    minHeight: 52,
    paddingHorizontal: GUTTER - 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  body: {
    ...shared.contentWidth,
    maxWidth: 520,
    paddingHorizontal: GUTTER,
  },
  cover: { gap: 8, paddingTop: 40, paddingBottom: 12 },
  brand: {
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: colors.ink,
  },
  coverDetail: { fontSize: 17, lineHeight: 22, color: colors.muted },
  heading: { gap: 6, paddingTop: 16, paddingBottom: 4 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.ink,
  },
  detail: { fontSize: 15, lineHeight: 21, color: colors.muted },
  form: { gap: 12, paddingTop: 20 },
  footer: { marginTop: 'auto', paddingTop: space.xl },

  field: {
    minHeight: 56,
    borderRadius: 12,
    backgroundColor: FILL,
    borderWidth: 1.5,
    borderColor: FILL,
    paddingHorizontal: 16,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fieldFocused: { borderColor: colors.ink },
  fieldReadOnly: { opacity: 0.6 },
  fieldLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: colors.muted,
  },
  fieldInput: {
    minHeight: 24,
    padding: 0,
    fontSize: 17,
    lineHeight: 22,
    color: colors.ink,
  },
  eye: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },

  button: {
    minHeight: 52,
    borderRadius: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonFilled: { backgroundColor: colors.ink },
  buttonOutline: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: OUTLINE,
  },
  buttonLabel: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  dim: { opacity: 0.55 },

  link: {
    minHeight: 44,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  linkText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.ink,
  },
  linkMuted: { color: colors.muted },
});
