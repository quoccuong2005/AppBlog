import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { postApi } from '../api/post.api';
import type { CreatePostPayload } from '../api/content.models';
import { PostForm, type PostFormValues } from '../components/PostForm';
import { Content, Icon, Screen } from '../components/ui';
import { PageHeader } from '../design/PageHeader';
import { ev, radius, space, text } from '../design/tokens';
import type { RootStackParams } from '../navigation/types';

export function CreatePostScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();

  async function handleCreate(values: PostFormValues): Promise<string> {
    const payload: CreatePostPayload = {
      title: values.title,
      content: values.content,
      category_id: values.category_id,
      ...(values.thumbnail ? { thumbnail: values.thumbnail } : {}),
    };
    try {
      const post = await postApi.create(payload);
      navigation.navigate('MyPosts');
      return `Bài viết “${post.title}” đã được gửi và đang chờ duyệt.`;
    } catch (failure) {
      if (
        failure instanceof Error &&
        failure.message === 'Máy chủ trả về bài viết không hợp lệ.'
      ) {
        navigation.navigate('MyPosts');
        return 'Yêu cầu đã được gửi. Đang đồng bộ danh sách bài viết của bạn.';
      }
      throw failure;
    }
  }

  return (
    <Screen>
      <Content keyboard contentContainerStyle={styles.content}>
        <PageHeader
          title="Viết bài"
          subtitle="Chia sẻ câu chuyện của bạn với cộng đồng."
        />
        <View style={styles.review}>
          <View style={styles.reviewIcon}>
            <Icon name="clock" size={16} color={ev.accentDark} />
          </View>
          <Text style={styles.reviewText}>
            Bài viết sẽ được quản trị viên duyệt trước khi xuất hiện công khai.
          </Text>
        </View>
        <PostForm
          heading="Bài viết mới"
          subtitle="Các mục có dấu * là bắt buộc."
          submitLabel="Gửi bài chờ duyệt"
          submitIcon="send"
          resetOnSuccess
          onSubmit={handleCreate}
        />
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.lg, paddingBottom: space.xxl },
  review: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.xs,
    padding: space.sm,
    borderRadius: radius.md,
    backgroundColor: ev.violetWash,
  },
  reviewIcon: { marginTop: 2 },
  reviewText: {
    ...StyleSheet.flatten(text.caption),
    flex: 1,
    color: ev.accentDark,
  },
});
