import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { postApi } from '../api/post.api';
import type { CreatePostPayload } from '../api/content.models';
import { PostForm, type PostFormValues } from '../components/PostForm';
import { Brand, Content, Screen } from '../components/ui';
import type { RootStackParams } from '../navigation/types';
import { type } from '../theme';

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
        <Brand />
        <View style={styles.header}>
          <Text accessibilityRole="header" style={type.display}>
            Viết bài
          </Text>
          <Text style={type.muted}>Chia sẻ câu chuyện của bạn với cộng đồng.</Text>
        </View>
        <PostForm
          heading="Bài viết mới"
          subtitle="Bài viết sẽ được gửi duyệt trước khi xuất hiện công khai."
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
  content: { gap: 20, paddingBottom: 32 },
  header: { gap: 5 },
});
