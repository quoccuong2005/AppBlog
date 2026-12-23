import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { launchImageLibrary } from 'react-native-image-picker';
import { userApi } from '../../api/user.api';
import { useAuth } from '../../auth/AuthContext';
import { validateNewPassword } from '../../auth/validation';
import { MenuGroup, MenuRow } from '../../components/MenuRow';
import { SignOutButton } from '../../components/SignOutButton';
import {
  Avatar,
  Button,
  Content,
  Field,
  Notice,
  Screen,
} from '../../components/ui';
import { useSubmission } from '../../hooks/useSubmission';
import type { RootStackParams } from '../../navigation/types';
import { FadeIn } from '../../design/Motion';
import { HEADING_FONT_SCALE, space } from '../../design/tokens';
import { colors } from '../../theme';

export function UserProfileScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();
  const { state, refreshUser } = useAuth();
  const refresh = useSubmission();
  const user = state.user;
  if (!user) {
    return null;
  }

  return (
    <Screen>
      <Content
        contentContainerStyle={styles.profileContent}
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
        {refresh.error && <Notice message={refresh.error} />}
        <FadeIn style={styles.identity}>
          <View style={styles.identityTop}>
            <View style={styles.identityText}>
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={HEADING_FONT_SCALE}
                style={styles.identityName}
              >
                {user.name}
              </Text>
              <Text style={styles.role}>
                {user.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
              </Text>
              <Text style={styles.email} numberOfLines={1}>
                {user.email}
              </Text>
            </View>
            <Avatar name={user.name} uri={user.avatar} size={72} />
          </View>
          <Text style={[styles.identityBio, !user.bio && styles.bioEmpty]}>
            {user.bio || 'Chưa có giới thiệu'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sửa hồ sơ"
            onPress={() => navigation.navigate('EditProfile')}
            style={({ pressed }) => [
              styles.editButton,
              pressed && styles.editPressed,
            ]}
          >
            <Text style={styles.editLabel}>Sửa hồ sơ</Text>
          </Pressable>
        </FadeIn>
        <View>
          {user.role === 'admin' && (
            <MenuGroup title="Blog">
              <MenuRow
                title="Xem blog như người đọc"
                detail="Trang chủ, chuyên mục và tìm kiếm"
                icon="book-open"
                onPress={() => navigation.navigate('ReaderHome')}
              />
            </MenuGroup>
          )}
          {/* Admin accounts have no user content screens (no posting tab). */}
          {user.role !== 'admin' && (
            <MenuGroup title="Nội dung của bạn">
              <MenuRow
                title="Bài viết của tôi"
                icon="file-text"
                onPress={() => navigation.navigate('MyPosts')}
              />
              <MenuRow
                title="Bài viết đã thích"
                icon="heart"
                onPress={() => navigation.navigate('LikedPosts')}
              />
            </MenuGroup>
          )}
          <MenuGroup title="Tài khoản">
            <MenuRow
              title="Đổi mật khẩu"
              icon="lock"
              onPress={() => navigation.navigate('ChangePassword')}
            />
          </MenuGroup>
          <SignOutButton />
        </View>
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
  const [newAvatar, setNewAvatar] = useState<string>();
  const picker = useSubmission();
  const save = useSubmission();

  function chooseAvatar() {
    picker.submit(async () => {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        maxWidth: 128,
        maxHeight: 128,
        quality: 0.8,
        assetRepresentationMode: 'compatible',
        includeBase64: true,
      });
      if (result.didCancel) {
        return;
      }
      if (result.errorCode) {
        throw new Error('Không thể mở thư viện ảnh. Vui lòng thử lại.');
      }

      const photo = result.assets?.[0];
      if (!photo?.type || !/^image\/(jpeg|png|webp)$/i.test(photo.type)) {
        throw new Error('Vui lòng chọn ảnh JPG, PNG hoặc WebP.');
      }
      if (!photo.base64 || photo.base64.length > 90_000) {
        throw new Error('Không thể chuẩn bị ảnh này. Vui lòng chọn ảnh khác.');
      }

      setNewAvatar(`data:${photo.type};base64,${photo.base64}`);
    });
  }

  function saveProfile() {
    save.submit(async () => {
      const cleanName = name.trim();
      if (!cleanName) {
        throw new Error('Nhập tên hiển thị.');
      }
      await userApi.updateProfile({
        name: cleanName,
        bio: bio.trim(),
        ...(newAvatar ? { avatar: newAvatar } : {}),
      });
      await refreshUser();
      navigation.goBack();
    });
  }

  const busy = picker.busy || save.busy;
  return (
    <Screen grouped bottom>
      {/* Sheet-style bar: Hủy, the title, and Xong to save. */}
      <View style={styles.sheetBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hủy"
          disabled={save.busy}
          onPress={navigation.goBack}
          hitSlop={8}
          style={({ pressed }) => [styles.barSide, pressed && styles.dim]}
        >
          <Text style={styles.barAction}>Hủy</Text>
        </Pressable>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={HEADING_FONT_SCALE}
          style={styles.barTitle}
        >
          Sửa hồ sơ
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lưu hồ sơ"
          accessibilityState={{ busy: save.busy, disabled: busy }}
          disabled={busy}
          onPress={saveProfile}
          hitSlop={8}
          style={({ pressed }) => [
            styles.barSide,
            styles.barSideEnd,
            (pressed || busy) && styles.dim,
          ]}
        >
          {save.busy ? (
            <ActivityIndicator size="small" color={colors.ink} />
          ) : (
            <Text style={[styles.barAction, styles.barDone]}>Xong</Text>
          )}
        </Pressable>
      </View>
      <Content keyboard contentContainerStyle={styles.editContent}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chọn ảnh đại diện"
          accessibilityHint="Mở thư viện ảnh"
          accessibilityState={{ busy: picker.busy, disabled: busy }}
          disabled={busy}
          onPress={chooseAvatar}
          style={({ pressed }) => [styles.avatarPanel, pressed && styles.dim]}
        >
          <Avatar name={name} uri={newAvatar ?? state.user?.avatar} size={88} />
          <View style={styles.avatarAction}>
            {picker.busy && (
              <ActivityIndicator size="small" color={colors.ink} />
            )}
            <Text style={styles.avatarActionText}>Đổi ảnh đại diện</Text>
          </View>
          {newAvatar ? (
            <Text style={styles.avatarNote}>Ảnh mới chưa lưu</Text>
          ) : null}
        </Pressable>
        {picker.error && <Notice message={picker.error} />}

        <View style={styles.formCard}>
          <Field
            label="Tên hiển thị"
            value={name}
            onChangeText={setName}
            editable={!save.busy}
            autoCapitalize="words"
          />
          <Field
            label="Giới thiệu"
            placeholder="Viết vài dòng về bạn"
            multiline
            value={bio}
            onChangeText={setBio}
            editable={!save.busy}
          />
        </View>
        {save.error && <Notice message={save.error} />}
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
    <Screen title="Đổi mật khẩu" back={navigation.goBack} bottom grouped>
      <Content keyboard contentContainerStyle={styles.passwordContent}>
        <View style={styles.formCard}>
          <Field
            label="Mật khẩu hiện tại"
            password
            autoComplete="current-password"
            value={current}
            onChangeText={setCurrent}
            editable={!save.busy}
          />
          <Field
            label="Mật khẩu mới"
            password
            autoComplete="new-password"
            value={password}
            onChangeText={setPassword}
            editable={!save.busy}
          />
          <Field
            label="Nhập lại mật khẩu mới"
            password
            value={confirmation}
            onChangeText={setConfirmation}
            editable={!save.busy}
          />
        </View>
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
  profileContent: { paddingTop: space.lg, gap: space.md },
  // Threads-style identity: name and role left, avatar right.
  identity: { gap: 14 },
  identityTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  identityText: { flex: 1, gap: 1 },
  identityName: {
    fontSize: 26,
    lineHeight: 31,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.ink,
  },
  role: {
    fontSize: 15,
    lineHeight: 20,
    color: colors.muted,
    marginTop: 2,
  },
  email: { fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 2 },
  identityBio: { fontSize: 16, lineHeight: 22, color: colors.ink },
  bioEmpty: { color: '#8E8E93' },
  editButton: {
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D1D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPressed: { backgroundColor: '#F2F2F7' },
  editLabel: { fontSize: 15, fontWeight: '700', color: colors.ink },
  sheetBar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  barSide: { width: 80, minHeight: 44, justifyContent: 'center' },
  barSideEnd: { alignItems: 'flex-end' },
  barTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
  },
  barAction: { fontSize: 17, color: colors.ink },
  barDone: { fontWeight: '700' },
  dim: { opacity: 0.5 },
  editContent: { flexGrow: 1, paddingTop: space.lg, gap: 20 },
  avatarPanel: { alignItems: 'center', gap: 10 },
  avatarAction: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  avatarActionText: { fontSize: 15, fontWeight: '700', color: colors.ink },
  avatarNote: { fontSize: 13, color: colors.muted, marginTop: -6 },
  // White card of fields on the grouped background.
  formCard: {
    gap: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  passwordContent: { paddingTop: space.lg, gap: 16 },
});
