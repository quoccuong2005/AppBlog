import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { errorMessage } from '../api/client';
import type { Post, UpdatePostPayload } from '../api/content.models';
import { postApi } from '../api/post.api';
import { useAuth } from '../auth/AuthContext';
import {
  ComposeHeader,
  PostForm,
  SubmitAction,
  type PostFormValues,
} from '../components/PostForm';
import { Button, Content, Icon, Notice, Screen } from '../components/ui';
import type { RootStackParams } from '../navigation/types';
import { ArticleSkeleton } from '../design/Skeleton';
import { ev } from '../design/tokens';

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
  const user = useAuth().state.user;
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

  const rejectedBanner =
    currentPost.status === 'rejected' ? (
      <View style={styles.rejected} accessibilityRole="alert">
        <Icon name="alert-circle" size={18} color={ev.danger} />
        <Text style={styles.rejectedText}>
          <Text style={styles.rejectedLead}>Bị từ chối: </Text>
          {currentPost.reject_reason
            ? `${currentPost.reject_reason}. Sửa xong bài sẽ được gửi duyệt lại.`
            : 'Sửa xong bài sẽ được gửi duyệt lại.'}
        </Text>
      </View>
    ) : null;

  if (loadingDetail || detailError) {
    return (
      <Screen bottom>
        <ComposeHeader
          title="Sửa bài"
          onCancel={navigation.goBack}
          action={
            <SubmitAction
              label="Lưu thay đổi"
              shortLabel="Lưu"
              disabled
              onPress={() => undefined}
            />
          }
        />
        <Content contentContainerStyle={styles.content}>
          {loadingDetail ? (
            <ArticleSkeleton label="Đang tải chi tiết bài viết" />
          ) : (
            <View style={styles.errorState}>
              <Notice message={detailError} />
              <Button
                label="Thử lại"
                variant="secondary"
                onPress={loadDetail}
              />
            </View>
          )}
        </Content>
      </Screen>
    );
  }

  return (
    <Screen bottom>
      <PostForm
        heading="Sửa bài"
        submitLabel="Lưu thay đổi"
        submitShortLabel="Lưu"
        onCancel={navigation.goBack}
        cancelHint="Bỏ thay đổi chưa lưu và quay lại"
        author={user ? { name: user.name, avatar: user.avatar } : null}
        banner={
          blockedMessage || rejectedBanner ? (
            <>
              {blockedMessage && <Notice message={blockedMessage} />}
              {rejectedBanner}
            </>
          ) : undefined
        }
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingTop: 16, paddingBottom: 32 },
  errorState: {
    gap: 12,
    paddingVertical: 20,
  },
  rejected: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: ev.dangerBg,
  },
  rejectedText: { flex: 1, fontSize: 15, lineHeight: 21, color: ev.ink },
  rejectedLead: { fontWeight: '700', color: ev.danger },
});
