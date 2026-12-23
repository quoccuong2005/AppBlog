import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { postApi } from '../api/post.api';
import type { CreatePostPayload } from '../api/content.models';
import { useAuth } from '../auth/AuthContext';
import { PostForm, type PostFormValues } from '../components/PostForm';
import { Screen } from '../components/ui';
import type { RootStackParams } from '../navigation/types';

export function CreatePostScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();
  const { state } = useAuth();
  const user = state.user;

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
      <PostForm
        heading="Bài viết mới"
        submitLabel="Gửi bài chờ duyệt"
        submitShortLabel="Đăng"
        // The compose tab keeps its draft: "Hủy" only goes back to the feed.
        onCancel={() => navigation.navigate('Main', { screen: 'Home' })}
        cancelHint="Về Trang chủ, bản nháp vẫn được giữ"
        author={user ? { name: user.name, avatar: user.avatar } : null}
        footnote="Bài sẽ hiển thị sau khi Admin duyệt."
        resetOnSuccess
        onSubmit={handleCreate}
      />
    </Screen>
  );
}
