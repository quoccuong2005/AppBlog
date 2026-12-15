import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { postApi } from '../api/post.api';
import type { Post, UpdatePostPayload } from '../api/content.models';
import { PostForm, type PostFormValues } from '../components/PostForm';
import { Content, Notice, Screen } from '../components/ui';
import type { RootStackParams } from '../navigation/types';
import { type } from '../theme';

type Props = NativeStackScreenProps<RootStackParams, 'EditPost'>;

const blockedMessages: Partial<Record<Post['status'], string>> = {
  approved: 'Bài viết đã được duyệt nên không thể chỉnh sửa.',
  hidden: 'Bài viết đã bị ẩn nên không thể chỉnh sửa.',
};

/** Native screen for editing an author's pending or rejected post. */
export function EditPostScreen({ route, navigation }: Props) {
  const [currentPost, setCurrentPost] = useState<Post>(route.params.post);
  const blockedMessage = blockedMessages[currentPost.status];
  const editable = !blockedMessage;

  async function handleSave(values: PostFormValues): Promise<string> {
    const payload: UpdatePostPayload = {};
    if (values.title !== currentPost.title) {
      payload.title = values.title;
    }
    if (values.content && values.content !== currentPost.content) {
      payload.content = values.content;
    }
    if (values.category_id > 0 && values.category_id !== currentPost.category_id) {
      payload.category_id = values.category_id;
    }
    if (values.thumbnail !== currentPost.thumbnail) {
      payload.thumbnail = values.thumbnail;
    }
    if (Object.keys(payload).length === 0) {
      throw new Error('Chưa có thay đổi nào để lưu.');
    }

    const wasRejected = currentPost.status === 'rejected';
    const updated = await postApi.update(currentPost.id, payload);
    setCurrentPost(previous => ({
      ...previous,
      ...updated,
      reject_reason: updated.reject_reason ?? null,
    }));
    if (navigation.canGoBack?.()) {
      navigation.goBack();
    }
    return wasRejected
      ? `Bài viết “${updated.title}” đã được gửi duyệt lại.`
      : `Đã lưu thay đổi cho bài viết “${updated.title}”.`;
  }

  return (
    <Screen title="Chỉnh sửa bài viết" back={navigation.goBack} bottom>
      <Content keyboard contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={type.display}>
            Chỉnh sửa bài viết
          </Text>
          <Text style={type.muted}>
            Cập nhật nội dung bài viết của bạn trước khi duyệt.
          </Text>
        </View>
        {blockedMessage && <Notice message={blockedMessage} />}
        {currentPost.status === 'rejected' && (
          <Notice
            message={
              currentPost.reject_reason
                ? `Lý do từ chối: ${currentPost.reject_reason}. Khi lưu thay đổi, bài viết sẽ được gửi duyệt lại.`
                : 'Bài viết bị từ chối. Khi lưu thay đổi, bài viết sẽ được gửi duyệt lại.'
            }
          />
        )}
        {editable && currentPost.content === undefined && (
          <Text style={type.small}>
            Danh sách bài viết không trả về nội dung cũ. Bạn có thể sửa tiêu đề, ảnh bìa, danh mục hoặc nhập nội dung mới nếu muốn cập nhật.
          </Text>
        )}
        <PostForm
          heading="Nội dung bài viết"
          subtitle="Chỉ những thay đổi hợp lệ mới được gửi lên máy chủ."
          submitLabel="Lưu thay đổi"
          submitIcon="check"
          initialValues={{
            title: currentPost.title,
            content: currentPost.content,
            thumbnail: currentPost.thumbnail,
            category_id: currentPost.category_id,
          }}
          initialCategoryName={currentPost.category_name ?? undefined}
          contentLabel={
            currentPost.content === undefined
              ? 'Nội dung bài viết (tùy chọn cập nhật)'
              : 'Nội dung *'
          }
          contentOptional={currentPost.content === undefined}
          categoryOptional={currentPost.category_id === undefined}
          disabled={!editable}
          onSubmit={handleSave}
        />
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingBottom: 32 },
  header: { gap: 5 },
});
