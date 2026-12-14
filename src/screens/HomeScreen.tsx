import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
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
  shared,
  type IconName,
} from '../components/ui';
import { useSubmission } from '../hooks/useSubmission';
import type { MainTabParams } from '../navigation/types';
import { type } from '../theme';

export function HomeScreen({
  navigation,
}: BottomTabScreenProps<MainTabParams, 'Home'>) {
  const { state } = useAuth();
  const opening = useSubmission();
  const user = state.user;
  if (!user) {
    return null;
  }
  return (
    <Screen>
      <Content contentContainerStyle={styles.home}>
        <Brand />
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={type.display}>
            Trang chủ
          </Text>
          <Text style={type.muted}>Xin chào, {user.name}</Text>
        </View>
        <BlogCover
          opening={opening.busy}
          onOpen={() =>
            opening.submit(() => Linking.openURL(`${BLOG_URL}/blog`))
          }
        />
        {opening.error && <Notice message={opening.error} />}
        <View style={styles.shortcuts}>
          <Text accessibilityRole="header" style={type.heading}>
            Truy cập nhanh
          </Text>
          <View style={styles.tiles}>
            <MenuRow
              title="Thông báo"
              detail="Xem cập nhật mới"
              icon="bell"
              tile="rose"
              onPress={() => navigation.navigate('Notifications')}
            />
            <MenuRow
              title="Cá nhân"
              detail="Hồ sơ và mật khẩu"
              icon="user"
              tile="violet"
              onPress={() => navigation.navigate('Profile')}
            />
          </View>
        </View>
      </Content>
    </Screen>
  );
}

function WebFeature({
  title,
  detail,
  icon,
  path,
}: {
  title: string;
  detail: string;
  icon: IconName;
  path: string;
}) {
  const opening = useSubmission();
  return (
    <Screen>
      <Content>
        <Brand />
        <Text accessibilityRole="header" style={type.display}>
          {title}
        </Text>
        <View style={[shared.card, styles.webCard]}>
          <EmptyState
            icon={icon}
            title={detail}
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
        </View>
      </Content>
    </Screen>
  );
}

export function CategoriesScreen() {
  return (
    <WebFeature
      title="Chuyên mục"
      detail="Khám phá bài viết theo chủ đề"
      icon="grid"
      path="/topics"
    />
  );
}

export function CreatePostScreen() {
  return (
    <WebFeature
      title="Viết bài"
      detail="Mở trình soạn thảo trên web"
      icon="edit-3"
      path="/create"
    />
  );
}

const styles = StyleSheet.create({
  home: { gap: 23, paddingTop: 18, paddingBottom: 30 },
  intro: { gap: 4 },
  shortcuts: { gap: 11 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  webCard: { paddingVertical: 23, gap: 12 },
});
