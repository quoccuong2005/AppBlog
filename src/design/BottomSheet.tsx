// [TV3] Bottom sheet on Modal + Animated. The scrim fades; the sheet slides up
// (fades only with Reduce Motion). It stays mounted until the exit animation
// ends, then reports `onClosed`.
import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconAction } from './Button';
import {
  HEADING_FONT_SCALE,
  elevation,
  ev,
  motion,
  radius,
  space,
  text,
} from './tokens';
import { useReducedMotion } from './useReducedMotion';

const SLIDE = 48;

export function BottomSheet({
  visible,
  title,
  detail,
  onClose,
  children,
  dismissible = true,
}: {
  visible: boolean;
  title: string;
  detail?: string;
  onClose: () => void;
  children: ReactNode;
  /** False while a request is running: scrim tap and close are ignored. */
  dismissible?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
    }
  }, [visible]);

  useEffect(() => {
    if (!mounted) {
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? motion.slow : motion.exit,
      easing: visible ? motion.enterEasing : motion.exitEasing,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && !visible) {
        setMounted(false);
      }
    });
    return () => animation.stop();
  }, [mounted, progress, visible]);

  const close = () => {
    if (dismissible) {
      onClose();
    }
  };

  const translateY = reduced
    ? 0
    : progress.interpolate({ inputRange: [0, 1], outputRange: [SLIDE, 0] });

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={close}
      statusBarTranslucent
    >
      <Animated.View style={[styles.scrim, { opacity: progress }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng"
          style={StyleSheet.absoluteFill}
          onPress={close}
        />
      </Animated.View>
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.holder}
        pointerEvents="box-none"
      >
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, space.md) + space.xs },
            { opacity: progress, transform: [{ translateY }] },
          ]}
        >
          <View style={styles.handle} accessible={false} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={HEADING_FONT_SCALE}
                style={text.title}
              >
                {title}
              </Text>
              {detail && <Text style={text.caption}>{detail}</Text>}
            </View>
            <IconAction
              icon="x"
              label="Đóng"
              onPress={close}
              disabled={!dismissible}
            />
          </View>
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.body}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: ev.scrim },
  holder: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: ev.surface,
    borderTopLeftRadius: radius.lg + 4,
    borderTopRightRadius: radius.lg + 4,
    paddingHorizontal: space.lg,
    paddingTop: space.xs,
    maxHeight: '90%',
    gap: space.md,
    ...elevation.sheet,
  },
  body: { gap: space.sm },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: ev.handle,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  headerText: { flex: 1, gap: space.xxs, paddingTop: space.xs },
});
