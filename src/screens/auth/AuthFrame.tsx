// Authentication shell (direction A): plain white page. Sign-in shows the app
// mark and one line about the app; other steps get a back control. Then a
// large title, one line of guidance and the form.
import React, { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brand, IconButton, shared } from '../../components/ui';
import { FadeIn } from '../../design/Motion';
import { HEADING_FONT_SCALE, space } from '../../design/tokens';
import { colors, spacing, type } from '../../theme';

export function AuthFrame({
  children,
  title,
  detail,
  back,
  cover = false,
  onClose,
}: {
  children: ReactNode;
  title: string;
  detail: string;
  back?: () => void;
  cover?: boolean;
  /** Shown when sign-in was opened over the app: close and keep browsing. */
  onClose?: () => void;
}) {
  const heading = (
    <View style={styles.heading}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={HEADING_FONT_SCALE}
        style={type.display}
      >
        {title}
      </Text>
      <Text style={type.muted}>{detail}</Text>
    </View>
  );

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
          {onClose ? (
            <View style={styles.closeRow}>
              <IconButton name="x" label="Đóng" onPress={onClose} />
            </View>
          ) : null}
          <View
            style={[
              styles.bar,
              cover && styles.barCover,
              cover && onClose && styles.barCoverSheet,
            ]}
          >
            {back ? (
              <IconButton name="chevron-left" label="Quay lại" onPress={back} />
            ) : (
              <View style={styles.brandBlock}>
                <Brand />
                {cover ? (
                  <Text
                    maxFontSizeMultiplier={HEADING_FONT_SCALE}
                    style={styles.tagline}
                  >
                    Đọc, viết và thảo luận về công nghệ.
                  </Text>
                ) : null}
              </View>
            )}
          </View>
          <FadeIn style={styles.body}>
            {heading}
            {children}
          </FadeIn>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  grow: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: space.xxl },
  bar: {
    ...shared.contentWidth,
    maxWidth: 520,
    minHeight: 52,
    paddingHorizontal: spacing.gutter - 6,
    justifyContent: 'center',
  },
  // Sign-in: the app mark and one line about the app, with room above.
  barCover: { paddingTop: space.xxl, paddingHorizontal: spacing.gutter },
  // Opened as a sheet over the app: the close row already gives top room.
  barCoverSheet: { paddingTop: 0 },
  closeRow: {
    ...shared.contentWidth,
    maxWidth: 520,
    minHeight: 52,
    paddingHorizontal: spacing.gutter - 6,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  brandBlock: { gap: space.xs },
  tagline: { ...StyleSheet.flatten(type.muted), fontSize: 17, lineHeight: 22 },
  body: {
    ...shared.contentWidth,
    maxWidth: 520,
    paddingHorizontal: spacing.gutter,
    paddingTop: space.md,
    gap: space.lg,
  },
  heading: { gap: space.xxs },
});
