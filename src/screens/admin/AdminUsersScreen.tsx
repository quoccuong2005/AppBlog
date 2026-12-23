import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { adminUserApi } from '../../api/adminUser.api';
import { isTrue, type User } from '../../api/models';
import { LoadingRows } from '../../components/LoadingRows';
import {
  Avatar,
  EmptyState,
  Notice,
  Screen,
  shared,
  TextButton,
} from '../../components/ui';
import { usePagedList } from '../../hooks/usePagedList';
import { useSubmission } from '../../hooks/useSubmission';
import { SearchBar } from '../../design/SearchBar';
import { ev, space } from '../../design/tokens';
import { colors } from '../../theme';

export function AdminUsersScreen() {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const list = usePagedList(adminUserApi.list, query);
  const mutation = useSubmission();

  useEffect(() => {
    const timer = setTimeout(() => setQuery(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);

  function confirmToggle(user: User, active: boolean) {
    const action = active ? 'Khóa tài khoản' : 'Mở khóa tài khoản';
    Alert.alert(action, `${action} của ${user.name} (${user.email})?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: active ? 'Khóa' : 'Mở khóa',
        style: active ? 'destructive' : 'default',
        onPress: () =>
          mutation.submit(async () => {
            try {
              const next = await adminUserApi.toggleActive(user.id);
              if (next === undefined) {
                await list.reload();
              } else {
                list.setItems(items =>
                  items.map(item =>
                    item.id === user.id
                      ? { ...item, is_active: isTrue(next) }
                      : item,
                  ),
                );
              }
            } catch (failure) {
              await list.reload();
              throw failure;
            }
          }),
      },
    ]);
  }

  return (
    <Screen title="Người dùng" bottom>
      <FlatList
        data={list.items}
        style={shared.contentWidth}
        contentContainerStyle={[shared.list, styles.rows]}
        keyboardShouldPersistTaps="handled"
        keyExtractor={user => String(user.id)}
        refreshing={list.mode === 'refreshing'}
        onRefresh={list.reload}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.35}
        ListHeaderComponent={
          <View style={styles.header}>
            <SearchBar
              label="Tìm theo tên hoặc email"
              placeholder="Tìm theo tên hoặc email"
              value={input}
              onChangeText={setInput}
              editable={!mutation.busy}
            />
            {list.error && (
              <View style={styles.errorBox}>
                <Notice message={list.error} />
                <TextButton
                  label="Thử lại"
                  icon="refresh-cw"
                  onPress={list.reload}
                />
              </View>
            )}
            {mutation.error && <Notice message={mutation.error} />}
          </View>
        }
        ListEmptyComponent={
          list.mode === 'loading' ? (
            <LoadingRows />
          ) : list.error ? undefined : (
            <EmptyState
              icon="users"
              title={query ? 'Không tìm thấy người dùng' : 'Chưa có người dùng'}
              detail={
                query ? 'Thử tìm với tên hoặc địa chỉ email khác.' : undefined
              }
            />
          )
        }
        ListFooterComponent={
          list.mode === 'more' ? (
            <ActivityIndicator color={colors.accent} style={styles.footer} />
          ) : undefined
        }
        renderItem={({ item }) => {
          const active = item.is_active === undefined || isTrue(item.is_active);
          const toggleDisabled =
            mutation.busy || list.mode !== 'ready' || query !== input.trim();
          return (
            <View style={styles.card}>
              <Avatar name={item.name} uri={item.avatar} size={40} />
              <View style={styles.identity}>
                <View style={styles.nameRow}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <View
                    style={[
                      styles.role,
                      item.role === 'admin' && styles.roleAdmin,
                    ]}
                  >
                    <Text
                      style={[
                        styles.roleText,
                        item.role === 'admin' && styles.roleTextAdmin,
                      ]}
                    >
                      {item.role === 'admin' ? 'Quản trị' : 'Thành viên'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.email} numberOfLines={1}>
                  {item.email}
                </Text>
                <View style={styles.statusRow}>
                  <View
                    style={[
                      styles.dot,
                      {
                        backgroundColor: active
                          ? colors.success
                          : colors.danger,
                      },
                    ]}
                  />
                  <Text style={styles.status}>
                    {active ? 'Đang hoạt động' : 'Đã khóa'}
                  </Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${active ? 'Khóa' : 'Mở khóa'} ${
                  item.name
                }`}
                disabled={toggleDisabled}
                accessibilityState={{ disabled: toggleDisabled }}
                onPress={() => confirmToggle(item, active)}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.toggle,
                  (pressed || toggleDisabled) && styles.dim,
                ]}
              >
                <Text
                  style={[styles.toggleText, active && styles.toggleTextLock]}
                >
                  {active ? 'Khóa' : 'Mở khóa'}
                </Text>
              </Pressable>
            </View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 0 },
  header: { gap: space.sm, paddingTop: space.xs, paddingBottom: space.xs },
  errorBox: { gap: space.xxs },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  identity: { flex: 1, minWidth: 0, gap: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: {
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
    color: ev.ink,
  },
  role: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D1D1D6',
  },
  roleAdmin: { backgroundColor: ev.ink, borderColor: ev.ink },
  roleText: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: ev.ink },
  roleTextAdmin: { color: ev.surface },
  email: { fontSize: 13, lineHeight: 18, color: ev.muted },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  status: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: ev.ink },
  toggle: {
    minHeight: 34,
    minWidth: 64,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D1D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: { fontSize: 13, fontWeight: '700', color: ev.ink },
  toggleTextLock: { color: colors.danger },
  dim: { opacity: 0.5 },
  footer: { marginVertical: 12 },
});
