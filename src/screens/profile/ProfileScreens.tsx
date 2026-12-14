import React, { useState } from 'react';
import { Alert, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { userApi } from '../../api/user.api';
import { useAuth } from '../../auth/AuthContext';
import { validateNewPassword } from '../../auth/validation';
import { MenuRow } from '../../components/MenuRow';
import {
  Avatar,
  Button,
  Content,
  Field,
  Notice,
  Screen,
  shared,
} from '../../components/ui';
import { useSubmission } from '../../hooks/useSubmission';
import type { RootStackParams } from '../../navigation/types';
import { colors, type } from '../../theme';

export function UserProfileScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();
  const { state, signOut, refreshUser } = useAuth();
  const refresh = useSubmission();
  const user = state.user;
  if (!user) {
    return null;
  }

  function confirmSignOut() {
    Alert.alert('Đăng xuất khỏi Dev.Log?', undefined, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: () => refresh.submit(signOut),
      },
    ]);
  }

  return (
    <Screen>
      <Content
        refreshControl={
          <RefreshControl
            refreshing={refresh.busy}
            tintColor={colors.accent}
            colors={[colors.accent]}
            onRefresh={() =>
              refresh.submit(async () => {
                await refreshUser();
              })
            }
          />
        }
      >
        <Text style={type.display} accessibilityRole="header">
          Cá nhân
        </Text>
        {refresh.error && <Notice message={refresh.error} />}
        <View style={[shared.card, styles.identity]}>
          <Avatar name={user.name} uri={user.avatar} size={70} />
          <View style={styles.identityText}>
            <Text style={type.heading}>{user.name}</Text>
            <Text style={type.muted}>{user.email}</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {user.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
            </Text>
          </View>
          {!!user.bio && (
            <Text style={[type.body, styles.bio]}>{user.bio}</Text>
          )}
        </View>
        {user.role === 'admin' && (
          <MenuRow
            prominent
            title="Bảng quản trị"
            detail="Thống kê và quản lý người dùng"
            icon="shield"
            onPress={() => navigation.navigate('Admin')}
          />
        )}
        <View style={styles.group}>
          <Text style={type.title}>Tài khoản</Text>
          <MenuRow
            title="Sửa hồ sơ"
            detail="Tên, ảnh đại diện, giới thiệu"
            icon="edit-3"
            onPress={() => navigation.navigate('EditProfile')}
          />
          <MenuRow
            title="Đổi mật khẩu"
            icon="lock"
            onPress={() => navigation.navigate('ChangePassword')}
          />
        </View>
        <Button
          label="Đăng xuất"
          variant="danger"
          icon="log-out"
          disabled={refresh.busy}
          onPress={confirmSignOut}
        />
      </Content>
    </Screen>
  );
}

export function EditProfileScreen({
  navigation,
}: NativeStackScreenProps<RootStackParams, 'EditProfile'>) {
  const { state, refreshUser } = useAuth();
  const [name, setName] = useState(state.user?.name ?? '');
  const [bio, setBio] = useState(state.user?.bio ?? '');
  const [avatar, setAvatar] = useState(state.user?.avatar ?? '');
  const save = useSubmission();

  return (
    <Screen title="Sửa hồ sơ" back={navigation.goBack} bottom>
      <Content keyboard>
        <View style={styles.preview}>
          <Avatar name={name} uri={avatar.trim()} size={70} />
        </View>
        <Field
          label="Tên hiển thị"
          icon="user"
          value={name}
          onChangeText={setName}
          editable={!save.busy}
          autoCapitalize="words"
        />
        <Field
          label="Địa chỉ ảnh đại diện"
          icon="image"
          placeholder="https://…"
          value={avatar}
          onChangeText={setAvatar}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          editable={!save.busy}
        />
        <Field
          label="Giới thiệu"
          placeholder="Viết vài dòng về bạn"
          multiline
          value={bio}
          onChangeText={setBio}
          editable={!save.busy}
        />
        {save.error && <Notice message={save.error} />}
        <Button
          label="Lưu hồ sơ"
          icon="check"
          busy={save.busy}
          onPress={() =>
            save.submit(async () => {
              const cleanAvatar = avatar.trim();
              if (!name.trim()) {
                throw new Error('Nhập tên hiển thị.');
              }
              if (cleanAvatar && !/^https:\/\/[^\s/]+/i.test(cleanAvatar)) {
                throw new Error('Nhập địa chỉ ảnh HTTPS hợp lệ.');
              }
              await userApi.updateProfile({
                name: name.trim(),
                bio: bio.trim(),
                avatar: cleanAvatar,
              });
              await refreshUser();
              navigation.goBack();
            })
          }
        />
      </Content>
    </Screen>
  );
}

export function ChangePasswordScreen({
  navigation,
}: NativeStackScreenProps<RootStackParams, 'ChangePassword'>) {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saved, setSaved] = useState(false);
  const save = useSubmission();

  return (
    <Screen title="Đổi mật khẩu" back={navigation.goBack} bottom>
      <Content keyboard>
        <Field
          label="Mật khẩu hiện tại"
          icon="lock"
          password
          autoComplete="current-password"
          value={current}
          onChangeText={setCurrent}
          editable={!save.busy}
        />
        <Field
          label="Mật khẩu mới"
          icon="lock"
          password
          autoComplete="new-password"
          value={password}
          onChangeText={setPassword}
          editable={!save.busy}
        />
        <Field
          label="Nhập lại mật khẩu mới"
          icon="lock"
          password
          value={confirmation}
          onChangeText={setConfirmation}
          editable={!save.busy}
        />
        {save.error ? (
          <Notice message={save.error} />
        ) : (
          saved && <Notice message="Đã đổi mật khẩu." tone="success" />
        )}
        <Button
          label="Lưu mật khẩu"
          icon="check"
          busy={save.busy}
          onPress={() =>
            save.submit(async () => {
              setSaved(false);
              if (!current) {
                throw new Error('Nhập mật khẩu hiện tại.');
              }
              validateNewPassword(password, confirmation);
              await userApi.changePassword(current, password);
              setCurrent('');
              setPassword('');
              setConfirmation('');
              setSaved(true);
            })
          }
        />
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { alignItems: 'center', gap: 11, paddingVertical: 22 },
  identityText: { alignItems: 'center', gap: 3 },
  badge: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: colors.lavender,
  },
  badgeText: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.accentDark,
    fontWeight: '700',
  },
  bio: { textAlign: 'center' },
  group: { gap: 9 },
  preview: { alignItems: 'center', paddingVertical: 5 },
});
