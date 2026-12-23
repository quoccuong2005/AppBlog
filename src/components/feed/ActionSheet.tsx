// [TV2] Menu hành động (menu 3 chấm quản trị trên bài viết).
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { elevation, ev, radius, space, text } from '../../design/tokens';
import { Icon, type IconName } from '../ui';

export interface SheetAction {
  key: string;
  label: string;
  icon: IconName;
  destructive?: boolean;
  onPress: () => void;
}

export function ActionSheet({
  visible,
  title,
  actions,
  onClose,
}: {
  visible: boolean;
  title?: string;
  actions: SheetAction[];
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      {/* The scrim is a sibling of the sheet (not its parent) so VoiceOver
          can reach every action inside the sheet. */}
      <View style={styles.backdrop} accessibilityViewIsModal>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng menu"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          style={[styles.sheet, { marginBottom: Math.max(insets.bottom, 16) }]}
        >
          {title && <Text style={styles.title}>{title}</Text>}
          {actions.map(action => {
            const color = action.destructive ? ev.danger : ev.ink;
            return (
              <Pressable
                key={action.key}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                style={({ pressed }) => [
                  styles.item,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  onClose();
                  action.onPress();
                }}
              >
                <View
                  style={[styles.mark, action.destructive && styles.dangerMark]}
                >
                  <Icon
                    name={action.icon}
                    size={18}
                    color={action.destructive ? ev.danger : ev.accentDark}
                  />
                </View>
                <Text style={[styles.label, { color }]}>{action.label}</Text>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            style={[styles.item, styles.cancel]}
            onPress={onClose}
          >
            <Text style={styles.cancelText}>Đóng</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: space.sm,
    backgroundColor: ev.scrim,
  },
  sheet: {
    ...StyleSheet.flatten(elevation.floating),
    backgroundColor: ev.surface,
    borderRadius: radius.lg + 2,
    overflow: 'hidden',
  },
  title: {
    ...StyleSheet.flatten(text.caption),
    textAlign: 'center',
    paddingVertical: space.sm,
  },
  item: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ev.line,
  },
  mark: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ev.lavender,
  },
  dangerMark: { backgroundColor: ev.dangerBg },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  pressed: { backgroundColor: ev.violetWash },
  cancel: {
    justifyContent: 'center',
    borderTopWidth: 6,
    borderTopColor: ev.background,
  },
  cancelText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: ev.accentDark,
  },
});
