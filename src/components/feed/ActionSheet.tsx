// [TV2] Menu hành động (menu 3 chấm quản trị trên bài viết).
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, type } from '../../theme';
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
      <Pressable
        accessibilityLabel="Đóng menu"
        style={styles.backdrop}
        onPress={onClose}
      >
        <View
          style={[styles.sheet, { marginBottom: Math.max(insets.bottom, 16) }]}
        >
          {title && <Text style={[type.small, styles.title]}>{title}</Text>}
          {actions.map(action => {
            const color = action.destructive ? colors.danger : colors.ink;
            return (
              <Pressable
                key={action.key}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.item,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  onClose();
                  action.onPress();
                }}
              >
                <Icon name={action.icon} size={19} color={color} />
                <Text style={[type.label, { color }]}>{action.label}</Text>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            style={[styles.item, styles.cancel]}
            onPress={onClose}
          >
            <Text style={[type.label, styles.cancelText]}>Đóng</Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    backgroundColor: 'rgba(29, 19, 55, 0.45)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    overflow: 'hidden',
  },
  title: { textAlign: 'center', paddingVertical: 12 },
  item: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  pressed: { backgroundColor: colors.violetWash },
  cancel: {
    justifyContent: 'center',
    borderTopWidth: 6,
    borderTopColor: colors.background,
  },
  cancelText: { color: colors.accentDark },
});
