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
  Icon,
  Notice,
  Screen,
} from '../../components/ui';
import { useSubmission } from '../../hooks/useSubmission';
import type { RootStackParams } from '../../navigation/types';
import { FadeIn } from '../../design/Motion';
import { PageHeader } from '../../design/PageHeader';
import { HEADING_FONT_SCALE } from '../../design/tokens';
import { colors, type } from '../../theme';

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
    <Screen grouped>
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
        <PageHeader title="Cá nhân" />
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
              <Text style={type.muted} numberOfLines={1}>
                {user.email}
              </Text>
            </View>
            <Avatar name={user.name} uri={user.avatar} size={72} />
          </View>
          {!!user.bio && <Text style={styles.identityBio}>{user.bio}</Text>}
          <Button
            label="Sửa hồ sơ"
            variant="secondary"
            onPress={() => navigation.navigate('EditProfile')}
          />
        </FadeIn>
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
              detail="Theo dõi trạng thái duyệt và chỉnh sửa"
              icon="file-text"
              onPress={() => navigation.navigate('MyPosts')}
            />
            <MenuRow
              title="Bài viết đã thích"
              detail="Xem lại các bài viết yêu thích"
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

  return (
    <Screen title="Sửa hồ sơ" back={navigation.goBack} bottom>
      <Content keyboard contentContainerStyle={styles.editContent}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chọn ảnh đại diện"
          accessibilityHint="Mở thư viện ảnh"
          accessibilityState={{
            busy: picker.busy,
            disabled: picker.busy || save.busy,
          }}
          disabled={picker.busy || save.busy}
          onPress={chooseAvatar}
          style={({ pressed }) => [
            styles.avatarPanel,
            pressed && styles.avatarPanelPressed,
          ]}
        >
          <View style={styles.avatarControl}>
            <View style={styles.editAvatarRing}>
              <Avatar
                name={name}
                uri={newAvatar ?? state.user?.avatar}
                size={100}
              />
            </View>
            <View style={styles.cameraBadge}>
              {picker.busy ? (
                <ActivityIndicator size="small" color={colors.surface} />
              ) : (
                <Icon name="camera" size={20} color={colors.surface} />
              )}
            </View>
          </View>
          <Text style={type.title}>Ảnh đại diện</Text>
          <Text style={type.muted}>
            {newAvatar ? 'Ảnh mới chưa lưu' : 'Chọn ảnh từ thư viện'}
          </Text>
        </Pressable>
        {picker.error && <Notice message={picker.error} />}

        <View style={styles.editForm}>
          <Field
            label="Tên hiển thị"
            icon="user"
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

        <View style={styles.profileActions}>
          {save.error && <Notice message={save.error} />}
          <Button
            label="Lưu hồ sơ"
            icon="check"
            busy={save.busy}
            disabled={picker.busy}
            onPress={saveProfile}
          />
        </View>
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
  identity: {
    gap: 12,
    padding: 16,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  identityTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  identityText: { flex: 1, gap: 1 },
  identityName: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.ink,
  },
  role: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.ink,
  },
  identityBio: { ...StyleSheet.flatten(type.muted), color: colors.ink },
  editContent: { flexGrow: 1, gap: 16 },
  avatarPanel: {
    alignItems: 'center',
    paddingVertical: 21,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.grouped,
    gap: 4,
  },
  avatarPanelPressed: { backgroundColor: '#E5E5EA' },
  avatarControl: { marginBottom: 8 },
  editAvatarRing: {
    padding: 5,
    borderRadius: 55,
    backgroundColor: colors.surface,
  },
  cameraBadge: {
    position: 'absolute',
    right: -4,
    bottom: -1,
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 3,
    borderColor: colors.grouped,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editForm: { gap: 20 },
  profileActions: { marginTop: 'auto', gap: 12, paddingTop: 4 },
});
