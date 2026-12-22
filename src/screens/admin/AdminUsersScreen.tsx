import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { StatusBadge } from '../../design/Badge';
import { SearchBar } from '../../design/SearchBar';
import { space, text } from '../../design/tokens';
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
          return (
            <View style={styles.card}>
              <View style={styles.topRow}>
                <Avatar name={item.name} uri={item.avatar} size={44} />
                <View style={styles.identity}>
                  <Text style={text.title} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={text.caption} numberOfLines={1}>
                    {item.email}
                  </Text>
                </View>
              </View>
              <View style={styles.cardFooter}>
                <View style={styles.badges}>
                  <StatusBadge
                    label={item.role === 'admin' ? 'Quản trị' : 'Thành viên'}
                    tone="accent"
                    icon={item.role === 'admin' ? 'shield' : 'user'}
                  />
                  <StatusBadge
                    label={active ? 'Đang hoạt động' : 'Đã khóa'}
                    tone={active ? 'success' : 'danger'}
                    icon={active ? 'check-circle' : 'lock'}
                  />
                </View>
                <TextButton
                  label={active ? 'Khóa' : 'Mở khóa'}
                  icon={active ? 'lock' : 'unlock'}
                  tone={active ? 'danger' : 'accent'}
                  disabled={
                    mutation.busy ||
                    list.mode !== 'ready' ||
                    query !== input.trim()
                  }
                  onPress={() => confirmToggle(item, active)}
                />
              </View>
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
    gap: space.xs,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  identity: { flex: 1, gap: 2 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: space.xs,
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  footer: { marginVertical: 12 },
});
