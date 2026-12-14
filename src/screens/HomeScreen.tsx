import React from 'react';
import { Linking, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { BLOG_URL } from '../api/config';
import { useAuth } from '../auth/AuthContext';
import { BlogCover } from '../components/BlogCover';
import { MenuRow } from '../components/MenuRow';
import {
  Brand,
  Button,
  Content,
  EmptyState,
  Notice,
  Screen,
  type IconName,
} from '../components/ui';
import { useSubmission } from '../hooks/useSubmission';
import type { MainTabParams } from '../navigation/types';
import { type } from '../theme';

export function HomeScreen({
  navigation,
}: BottomTabScreenProps<MainTabParams, 'Home'>) {
  const { state } = useAuth();
  const user = state.user;
  if (!user) {
    return null;
  }
  return (
    <Screen>
      <Content>
        <Brand />
        <View>
          <Text style={type.muted}>Xin chào, {user.name}</Text>
          <Text accessibilityRole="header" style={type.display}>
            Trang chủ
          </Text>
        </View>
        <BlogCover />
        <MenuRow
          title="Thông báo"
          detail="Xem hoạt động trên Dev.Log"
          icon="bell"
          onPress={() => navigation.navigate('Notifications')}
        />
        <MenuRow
          title="Cá nhân"
          detail="Hồ sơ và mật khẩu"
          icon="user"
          onPress={() => navigation.navigate('Profile')}
        />
        <WebFeature title="Bài viết" icon="book-open" path="/blog" />
      </Content>
    </Screen>
  );
}

function WebFeature({
  title,
  icon,
  path,
}: {
  title: string;
  icon: IconName;
  path: string;
}) {
  const opening = useSubmission();
  return (
    <>
      <EmptyState
        icon={icon}
        title={title}
        detail="Tính năng đang được phát triển trên mobile. Bạn có thể sử dụng bản web của Dev.Log."
        action={
          <Button
            label="Mở trên web"
            icon="external-link"
            variant="secondary"
            busy={opening.busy}
            onPress={() =>
              opening.submit(() => Linking.openURL(`${BLOG_URL}${path}`))
            }
          />
        }
      />
      {opening.error && <Notice message={opening.error} />}
    </>
  );
}

export function CategoriesScreen() {
  return (
    <Screen title="Chuyên mục">
      <Content>
        <WebFeature title="Chuyên mục" icon="grid" path="/topics" />
      </Content>
    </Screen>
  );
}

export function CreatePostScreen() {
  return (
    <Screen title="Viết bài">
      <Content>
        <WebFeature title="Viết bài" icon="edit-3" path="/create" />
      </Content>
    </Screen>
  );
}
