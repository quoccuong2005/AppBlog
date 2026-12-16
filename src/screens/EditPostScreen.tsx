import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { errorMessage } from '../api/client';
import type { Post, UpdatePostPayload } from '../api/content.models';
import { postApi } from '../api/post.api';
import { PostForm, type PostFormValues } from '../components/PostForm';
import { Button, Content, Notice, Screen } from '../components/ui';
import type { RootStackParams } from '../navigation/types';
import { colors, type } from '../theme';

type Props = NativeStackScreenProps<RootStackParams, 'EditPost'>;

const blockedMessages: Partial<Record<Post['status'], string>> = {
  approved: 'Bài viết đã được duyệt nên không thể chỉnh sửa.',
  hidden: 'Bài viết đã bị ẩn nên không thể chỉnh sửa.',
};

function hasEditableDetail(post: Post): boolean {
  return (
    typeof post.content === 'string' && typeof post.category_id === 'number'
  );
}

/** Native screen for editing an author's pending or rejected post. */
export function EditPostScreen({ route, navigation }: Props) {
  const initialPost = route.params.post;
  const [currentPost, setCurrentPost] = useState<Post>(initialPost);
  const [loadingDetail, setLoadingDetail] = useState(
    !hasEditableDetail(initialPost),
  );
  const [detailError, setDetailError] = useState('');
  const detailRequest = useRef<AbortController | null>(null);

  const loadDetail = useCallback(async () => {
    detailRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;
    setLoadingDetail(true);
    setDetailError('');
    try {
      const detail = await postApi.myPostDetail(
        initialPost.id,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        setCurrentPost(previous => ({ ...previous, ...detail }));
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setDetailError(errorMessage(failure));
      }
    } finally {
      if (detailRequest.current === controller) {
        detailRequest.current = null;
        setLoadingDetail(false);
      }
    }
  }, [initialPost.id]);

  useEffect(() => {
    if (!hasEditableDetail(initialPost)) {
      loadDetail();
    }
    return () => {
      detailRequest.current?.abort();
      detailRequest.current = null;
    };
  }, [initialPost, loadDetail]);

  const blockedMessage = blockedMessages[currentPost.status];
  const editable = !blockedMessage && !loadingDetail && !detailError;

  async function handleSave(values: PostFormValues): Promise<string> {
    const payload: UpdatePostPayload = {};
    if (values.title !== currentPost.title) {
      payload.title = values.title;
    }
    if (values.content !== currentPost.content) {
      payload.content = values.content;
    }
    if (values.category_id !== currentPost.category_id) {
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
        {loadingDetail ? (
          <View style={styles.loadingState}>
            <ActivityIndicator
              accessibilityLabel="Đang tải chi tiết bài viết"
              color={colors.accent}
            />
            <Text style={type.muted}>Đang tải nội dung bài viết...</Text>
          </View>
        ) : detailError ? (
          <View style={styles.errorState}>
            <Notice message={detailError} />
            <Button
              label="Thử lại"
              variant="secondary"
              onPress={loadDetail}
            />
          </View>
        ) : (
          <>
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
              contentLabel="Nội dung bài viết *"
              contentPlaceholder="Chỉnh sửa nội dung bài viết của bạn..."
              disabled={!editable}
              onSubmit={handleSave}
            />
          </>
        )}
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingBottom: 32 },
  header: { gap: 5 },
  loadingState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  errorState: {
    gap: 12,
    paddingVertical: 20,
  },
});
