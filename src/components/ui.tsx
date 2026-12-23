// Shared primitives used by every screen. The public names and props are kept
// stable; their look comes from the Editorial Violet design system (src/design).
import React, { useContext, useState, type ReactNode } from 'react';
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
import { Icon, type IconName } from '../design/Icon';
import { AnimatedNotice, type NoticeTone } from '../design/Feedback';
import { FadeIn, PressableScale } from '../design/Motion';
import { LogoMark } from './LogoMark';
import { TabBarInsetContext } from '../navigation/tabBarVisibility';
import {
  COMPACT_FONT_SCALE,
  HEADING_FONT_SCALE,
  ev,
  iconSize,
  radius,
  space,
  text,
} from '../design/tokens';
import { colors, spacing, type } from '../theme';

export { Icon };
export type { IconName };

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'light';

const buttonPalette: Record<
  ButtonVariant,
  { bg: string; fg: string; border: string }
> = {
  primary: { bg: colors.accent, fg: colors.surface, border: colors.accent },
  secondary: {
    bg: colors.lavender,
    fg: colors.accentDark,
    border: colors.lavender,
  },
  danger: { bg: colors.dangerBg, fg: colors.danger, border: colors.dangerBg },
  light: { bg: colors.surface, fg: colors.accentDark, border: ev.hairline },
};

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
  variant?: ButtonVariant;
  busy?: boolean;
  disabled?: boolean;
}) {
  const palette = buttonPalette[variant];
  const inactive = busy || disabled;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      style={[
        styles.button,
        variant === 'light' && styles.lightButton,
        { backgroundColor: palette.bg, borderColor: palette.border },
        disabled && !busy && styles.disabled,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        icon && <Icon name={icon} size={iconSize.md} color={palette.fg} />
      )}
      <Text
        maxFontSizeMultiplier={COMPACT_FONT_SCALE}
        style={[styles.buttonLabel, { color: palette.fg }]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

export function TextButton({
  label,
  onPress,
  disabled = false,
  icon,
  tone = 'accent',
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: IconName;
  tone?: 'accent' | 'muted' | 'danger';
  /** Fuller VoiceOver label when the visible label is short (e.g. adds an id). */
  accessibilityLabel?: string;
}) {
  const color =
    tone === 'danger'
      ? colors.danger
      : tone === 'muted'
      ? colors.muted
      : colors.accentDark;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4, left: 6, right: 6 }}
      style={({ pressed }) => [
        styles.textButton,
        pressed && styles.textPressed,
        disabled && styles.disabled,
      ]}
    >
      {icon && <Icon name={icon} size={iconSize.sm} color={color} />}
      <Text
        maxFontSizeMultiplier={COMPACT_FONT_SCALE}
        style={[styles.link, { color }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({
  label,
  name,
  onPress,
  tone = 'default',
}: {
  label: string;
  name: IconName;
  onPress: () => void;
  /** `plain` drops the surface (e.g. on a tinted header). */
  tone?: 'default' | 'plain';
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      scaleTo={0.9}
      style={[styles.iconButton, tone === 'plain' && styles.iconPlain]}
    >
      <Icon name={name} color={colors.accent} size={22} />
    </PressableScale>
  );
}

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <View
      style={styles.brand}
      accessible
      accessibilityRole="image"
      accessibilityLabel="AppBlog"
    >
      <LogoMark size={34} />
      <Text
        maxFontSizeMultiplier={HEADING_FONT_SCALE}
        style={[styles.wordmark, inverse && styles.wordmarkInverse]}
      >
        AppBlog
      </Text>
    </View>
  );
}

export function Field({
  label,
  icon,
  password,
  multiline,
  error,
  helper,
  labelAccessory,
  ...props
}: TextInputProps & {
  label: string;
  /** Control shown at the end of the label row, e.g. a mode switch. */
  labelAccessory?: ReactNode;
  icon?: IconName;
  password?: boolean;
  /** Inline error under the field (border turns red). */
  error?: string;
  helper?: string;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? colors.danger
    : focused
    ? colors.accent
    : ev.controlBorder;
  return (
    <View style={styles.field}>
      {labelAccessory ? (
        <View style={styles.labelRow}>
          <Text style={[text.label, styles.labelGrow]}>{label}</Text>
          {labelAccessory}
        </View>
      ) : (
        <Text style={text.label}>{label}</Text>
      )}
      <View
        style={[
          styles.inputWrap,
          { borderColor },
          multiline && styles.multiline,
          props.editable === false && styles.readOnly,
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
          accessibilityHint={error ?? helper ?? props.accessibilityHint}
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
      {error ? (
        <View style={styles.fieldError}>
          <Icon name="alert-circle" size={iconSize.sm} color={colors.danger} />
          <Text style={[text.caption, styles.fieldErrorText]}>{error}</Text>
        </View>
      ) : helper ? (
        <Text style={text.caption}>{helper}</Text>
      ) : null}
    </View>
  );
}

export function Notice({
  message,
  tone = 'error',
  title,
}: {
  message: string;
  tone?: NoticeTone;
  title?: string;
}) {
  return <AnimatedNotice message={message} tone={tone} title={title} />;
}

export function EmptyState({
  icon,
  title,
  detail,
  action,
  tone = 'neutral',
}: {
  icon: IconName;
  title: string;
  detail?: string;
  action?: ReactNode;
  tone?: 'neutral' | 'error';
}) {
  const error =
    tone === 'error' || icon === 'wifi-off' || icon === 'alert-circle';
  return (
    <FadeIn style={styles.empty}>
      <View style={[styles.emptyMark, error && styles.emptyMarkError]}>
        <Icon
          name={icon}
          size={iconSize.lg}
          color={error ? colors.danger : colors.muted}
        />
      </View>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={HEADING_FONT_SCALE}
        style={[styles.emptyTitle, styles.center]}
      >
        {title}
      </Text>
      {detail && <Text style={[type.muted, styles.center]}>{detail}</Text>}
      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </FadeIn>
  );
}

/**
 * Page shell. Tabs pass no `back`; stack screens pass `back` and get a compact
 * navigation bar (44-pt back control + title + optional trailing action).
 */
export function Screen({
  children,
  title,
  subtitle,
  back,
  bottom = false,
  right,
  grouped = false,
  underTabBar = false,
}: {
  children: ReactNode;
  /** Root screens (no `back`) show it as an iOS large title. */
  title?: string;
  /** One line of context under a root screen's large title. */
  subtitle?: string;
  back?: () => void;
  bottom?: boolean;
  /** Trailing header control (e.g. an IconButton). */
  right?: ReactNode;
  /** iOS grouped background (#F2F2F7) for settings-style screens. */
  grouped?: boolean;
  /**
   * In the reader tabs the tab bar floats over the screen, so content is kept
   * above it. A feed that scrolls under the bar (Home) sets this and pads its
   * own list instead.
   */
  underTabBar?: boolean;
}) {
  const tabBarInset = useContext(TabBarInsetContext);
  return (
    <SafeAreaView
      edges={
        bottom ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']
      }
      style={[
        styles.screen,
        grouped && styles.screenGrouped,
        !underTabBar && tabBarInset > 0 && { paddingBottom: tabBarInset },
      ]}
    >
      {title && !back ? (
        <View style={styles.largeBar}>
          <View style={styles.largeToolbar}>{right ?? null}</View>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={HEADING_FONT_SCALE}
            style={text.largeTitle}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              maxFontSizeMultiplier={COMPACT_FONT_SCALE}
              style={styles.largeSubtitle}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : back ? (
        <View style={styles.topBar}>
          {back && (
            <IconButton label="Quay lại" name="chevron-left" onPress={back} />
          )}
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            maxFontSizeMultiplier={HEADING_FONT_SCALE}
            style={styles.barTitle}
          >
            {title ?? ''}
          </Text>
          {right ?? <View style={styles.barSpacer} />}
        </View>
      ) : null}
      {children}
    </SafeAreaView>
  );
}

/**
 * `Screen`, or only its body when the screen is embedded in another screen
 * that already draws the title bar (the admin "Kiểm duyệt" tab).
 */
export function ScreenBody({
  embedded = false,
  ...props
}: Parameters<typeof Screen>[0] & { embedded?: boolean }) {
  return embedded ? (
    <View style={styles.embedded}>{props.children}</View>
  ) : (
    <Screen {...props} />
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
      keyboardDismissMode="interactive"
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
  size = 44,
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
        style={[styles.avatarImage, sizeStyle]}
        accessible={false}
      />
    );
  }
  return (
    <View style={[styles.avatar, sizeStyle]}>
      <Text
        allowFontScaling={false}
        style={[styles.avatarText, { fontSize: Math.round(size * 0.36) }]}
      >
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
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: ev.controlBorder,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: space.md,
  },
  list: {
    paddingHorizontal: spacing.gutter,
    paddingBottom: space.xxl,
    gap: space.sm,
  },
  /** Post lists: rows sit edge to edge, divided by their own hairline. */
  feedList: {
    paddingHorizontal: spacing.gutter,
    paddingBottom: space.xxl,
  },
});

const styles = StyleSheet.create({
  embedded: { flex: 1, paddingTop: space.sm },
  largeBar: {
    ...shared.contentWidth,
    paddingHorizontal: spacing.gutter,
    paddingTop: space.sm,
    paddingBottom: space.sm,
  },
  largeToolbar: {
    minHeight: 44,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginRight: -12,
  },
  largeSubtitle: {
    ...text.caption,
    fontSize: 15,
    lineHeight: 20,
    marginTop: 2,
  },
  grow: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  screenGrouped: { backgroundColor: colors.grouped },
  topBar: {
    ...shared.contentWidth,
    minHeight: 52,
    paddingHorizontal: spacing.gutter - 6,
    gap: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  barTitle: { ...type.title, flex: 1, textAlign: 'center' },
  barSpacer: { width: 44 },
  content: {
    ...shared.contentWidth,
    paddingHorizontal: spacing.gutter,
    paddingTop: space.sm,
    paddingBottom: space.xxl,
    gap: space.lg,
  },
  button: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.xs,
  },
  lightButton: { minHeight: 44, borderRadius: radius.pill },
  disabled: { opacity: 0.45 },
  buttonLabel: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    textAlign: 'center',
    flexShrink: 1,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPlain: { backgroundColor: 'transparent', borderColor: 'transparent' },
  textButton: {
    minHeight: 44,
    paddingHorizontal: 2,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: 6,
  },
  textPressed: { opacity: 0.55 },
  link: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
  },
  wordmark: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: colors.ink,
  },
  wordmarkInverse: { color: colors.surface },
  field: { gap: space.xs },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.xs,
  },
  labelGrow: { flexShrink: 1 },
  inputWrap: {
    minHeight: 50,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: space.sm + 2,
    paddingRight: 4,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  readOnly: { backgroundColor: ev.subtleSurface },
  input: {
    flex: 1,
    color: colors.ink,
    fontSize: 17,
    minHeight: 48,
    paddingHorizontal: 0,
    paddingVertical: 10,
  },
  multiline: { alignItems: 'flex-start' },
  multilineInput: {
    minHeight: 104,
    textAlignVertical: 'top',
    paddingTop: 13,
    paddingRight: 8,
  },
  eye: {
    width: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldError: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  fieldErrorText: { flex: 1, color: colors.danger },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.xxl,
    paddingHorizontal: space.lg,
    gap: space.xs,
  },
  emptyMark: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: ev.neutralBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  emptyMarkError: { backgroundColor: colors.dangerBg },
  emptyTitle: { ...type.title, fontSize: 20, lineHeight: 25 },
  emptyAction: {
    marginTop: space.sm,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  center: { textAlign: 'center' },
  avatar: {
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: { backgroundColor: colors.lavender },
  avatarText: { color: colors.accentDark, fontWeight: '700' },
});
