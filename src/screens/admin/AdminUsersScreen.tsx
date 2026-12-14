import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { adminUserApi } from '../../api/adminUser.api';
import { isTrue, type User } from '../../api/models';
import { LoadingRows } from '../../components/LoadingRows';
import {
  Avatar,
  EmptyState,
  Field,
  Notice,
  Screen,
  shared,
  TextButton,
} from '../../components/ui';
import { usePagedList } from '../../hooks/usePagedList';
import { useSubmission } from '../../hooks/useSubmission';
import type { AdminStackParams } from '../../navigation/types';
import { colors, type } from '../../theme';

export function AdminUsersScreen({
  navigation,
}: NativeStackScreenProps<AdminStackParams, 'AdminUsers'>) {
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
    <Screen title="Người dùng" back={navigation.goBack} bottom>
      <FlatList
        data={list.items}
        style={shared.contentWidth}
        contentContainerStyle={shared.list}
        keyboardShouldPersistTaps="handled"
        keyExtractor={user => String(user.id)}
        refreshing={list.mode === 'refreshing'}
        onRefresh={list.reload}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.35}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text accessibilityRole="header" style={type.heading}>
              Quản lý người dùng
            </Text>
            <Field
              label="Tìm theo tên hoặc email"
              placeholder="Tên hoặc email"
              icon="search"
              value={input}
              onChangeText={setInput}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!mutation.busy}
            />
            {list.error && (
              <>
                <Notice message={list.error} />
                <TextButton label="Thử lại" onPress={list.reload} />
              </>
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
            <View style={[shared.card, styles.card]}>
              <View style={shared.row}>
                <Avatar name={item.name} uri={item.avatar} />
                <View style={shared.grow}>
                  <Text style={type.title}>{item.name}</Text>
                  <Text style={type.muted}>{item.email}</Text>
                </View>
              </View>
              <View style={styles.cardFooter}>
                <View style={styles.badges}>
                  <Text style={styles.role}>
                    {item.role === 'admin' ? 'Quản trị' : 'Thành viên'}
                  </Text>
                  <Text
                    style={[
                      styles.status,
                      active ? styles.active : styles.locked,
                    ]}
                  >
                    {active ? 'Đang hoạt động' : 'Đã khóa'}
                  </Text>
                </View>
                <TextButton
                  label={active ? 'Khóa' : 'Mở khóa'}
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
  header: { gap: 14, marginVertical: 7 },
  card: { gap: 4, paddingBottom: 5 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: 6,
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  role: {
    color: colors.accentDark,
    backgroundColor: colors.lavender,
    fontSize: 11,
    fontWeight: '700',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  status: {
    fontSize: 11,
    fontWeight: '700',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  active: { color: colors.success, backgroundColor: colors.successBg },
  locked: { color: colors.danger, backgroundColor: colors.dangerBg },
  footer: { marginVertical: 12 },
});
