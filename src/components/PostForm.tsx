import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { errorMessage } from '../api/client';
import { uploadApi } from '../api/upload.api';
import { useSubmission } from '../hooks/useSubmission';
import { ev, space, text } from '../design/tokens';
import { CategoryPicker } from './CategoryPicker';
import { CoverPicker, type Cover } from './CoverPicker';
import { SegmentedTabs, type SegmentOption } from './feed/SegmentedTabs';
import { PostContent } from './PostContent';
import { Button, Field, Notice, type IconName } from './ui';
import { colors } from '../theme';

export interface PostFormValues {
  title: string;
  content: string;
  category_id: number;
  thumbnail: string | null;
}

interface Props {
  heading: string;
  subtitle: string;
  submitLabel: string;
  submitIcon: IconName;
  initialValues?: Partial<PostFormValues>;
  initialCategoryName?: string;
  contentLabel?: string;
  contentPlaceholder?: string;
  contentOptional?: boolean;
  categoryOptional?: boolean;
  disabled?: boolean;
  resetOnSuccess?: boolean;
  onSubmit: (values: PostFormValues) => Promise<string>;
}

const TITLE_REQUIRED = 'Vui lòng nhập tiêu đề bài viết.';
const CONTENT_REQUIRED = 'Vui lòng nhập nội dung bài viết.';
const CATEGORY_REQUIRED = 'Vui lòng chọn danh mục.';

type ContentMode = 'write' | 'preview';
const CONTENT_MODES: SegmentOption<ContentMode>[] = [
  { key: 'write', label: 'Soạn' },
  { key: 'preview', label: 'Xem trước' },
];
const MARKDOWN_HINT =
  'Hỗ trợ Markdown: ## tiêu đề, **đậm**, - danh sách, ``` khối code, | bảng |.';
const PREVIEW_PADDING = 16;

function initialCover(thumbnail: string | null | undefined): Cover | null {
  const url = thumbnail?.trim();
  return url ? { kind: 'remote', url } : null;
}

/** Shared controlled form for creating and editing posts. */
export function PostForm({
  heading,
  subtitle,
  submitLabel,
  submitIcon,
  initialValues,
  initialCategoryName,
  contentLabel,
  contentPlaceholder,
  contentOptional = false,
  categoryOptional = false,
  disabled = false,
  resetOnSuccess = false,
  onSubmit,
}: Props) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [content, setContent] = useState(initialValues?.content ?? '');
  const [cover, setCover] = useState<Cover | null>(() =>
    initialCover(initialValues?.thumbnail),
  );
  const [coverError, setCoverError] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(
    initialValues?.category_id ?? null,
  );
  const [success, setSuccess] = useState('');
  const [contentMode, setContentMode] = useState<ContentMode>('write');
  const [previewWidth, setPreviewWidth] = useState(0);
  const submission = useSubmission();
  const locked = disabled || submission.busy;
  /** A validation/server error is about the previous attempt: drop it as soon as the user edits. */
  const edited =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      if (!submission.busy && submission.error) {
        submission.setError('');
      }
    };

  /** The thumbnail to send without uploading, or undefined when a picked photo still needs uploading. */
  function readyThumbnail(): string | null | undefined {
    if (!cover) {
      return null;
    }
    if (cover.kind === 'remote') {
      return cover.url;
    }
    return cover.uploadedUrl;
  }

  /** Uploads a newly picked photo once; a retry reuses the URL already returned. */
  async function uploadCover(): Promise<string> {
    if (cover?.kind !== 'local') {
      throw new Error('Không có ảnh bìa để tải lên.');
    }
    setCoverError('');
    let url: string;
    try {
      url = await uploadApi.image(cover.image);
    } catch (failure) {
      const message = errorMessage(failure);
      setCoverError(message);
      throw new Error(message);
    }
    const uploaded = { ...cover, uploadedUrl: url };
    setCover(current => (current === cover ? uploaded : current));
    return url;
  }

  function handlePress() {
    if (disabled) {
      return;
    }
    submission.submit(async () => {
      setSuccess('');
      const trimmedTitle = title.trim();
      const trimmedContent = content.trim();
      if (!trimmedTitle) {
        throw new Error(TITLE_REQUIRED);
      }
      if (!contentOptional && !trimmedContent) {
        throw new Error(CONTENT_REQUIRED);
      }
      if (!categoryOptional && !categoryId) {
        throw new Error(CATEGORY_REQUIRED);
      }
      const ready = readyThumbnail();
      // Only await when an upload is needed, so a plain submit starts synchronously.
      const thumbnail = ready === undefined ? await uploadCover() : ready;
      const message = await onSubmit({
        title: trimmedTitle,
        content: trimmedContent,
        category_id: categoryId ?? 0,
        thumbnail,
      });
      setSuccess(message);
      if (resetOnSuccess) {
        setTitle('');
        setContent('');
        setCover(null);
        setCategoryId(null);
      }
    });
  }

  // Validation messages belong to one field: show them inline there.
  const fieldError = (messages: string[]) =>
    submission.error && messages.includes(submission.error)
      ? submission.error
      : undefined;
  const titleError = fieldError([TITLE_REQUIRED]);
  const contentError = fieldError([CONTENT_REQUIRED]);
  const categoryError = fieldError([CATEGORY_REQUIRED]);
  const thumbnailError =
    coverError && submission.error === coverError ? coverError : undefined;
  const generalError =
    submission.error &&
    !titleError &&
    !contentError &&
    !categoryError &&
    !thumbnailError
      ? submission.error
      : '';

  const resolvedContentLabel =
    contentLabel ??
    (contentOptional ? 'Nội dung bài viết (tùy chọn cập nhật)' : 'Nội dung *');
  const modeSwitch = (
    <View style={styles.modeSwitch}>
      <SegmentedTabs
        options={CONTENT_MODES}
        value={contentMode}
        onChange={setContentMode}
      />
    </View>
  );

  return (
    <View style={styles.form}>
      <View style={styles.formHeader}>
        <Text accessibilityRole="header" style={text.title}>
          {heading}
        </Text>
        <Text style={text.caption}>{subtitle}</Text>
      </View>
      <Field
        label="Tiêu đề *"
        placeholder="Đặt một tiêu đề hấp dẫn"
        value={title}
        onChangeText={edited(setTitle)}
        editable={!locked}
        maxLength={200}
        error={titleError}
        helper={`${title.length}/200 ký tự`}
      />
      {contentMode === 'write' ? (
        <Field
          label={resolvedContentLabel}
          labelAccessory={modeSwitch}
          helper={MARKDOWN_HINT}
          placeholder={
            contentPlaceholder ??
            (contentOptional
              ? 'Nhập nội dung mới nếu muốn cập nhật (để trống để giữ nguyên nội dung cũ)'
              : 'Bắt đầu viết câu chuyện của bạn...')
          }
          value={content}
          onChangeText={edited(setContent)}
          editable={!locked}
          multiline
          style={styles.contentInput}
          error={contentError}
        />
      ) : (
        <View style={styles.previewField}>
          <View style={styles.labelRow}>
            <Text style={[text.label, styles.labelGrow]}>
              {resolvedContentLabel}
            </Text>
            {modeSwitch}
          </View>
          <View
            style={[
              styles.previewBox,
              contentError ? styles.previewError : null,
            ]}
            onLayout={event =>
              setPreviewWidth(
                Math.max(
                  0,
                  event.nativeEvent.layout.width - PREVIEW_PADDING * 2 - 2,
                ),
              )
            }
          >
            {!content.trim() ? (
              <Text style={text.caption}>Chưa có nội dung để xem trước.</Text>
            ) : previewWidth > 0 ? (
              <PostContent
                content={content}
                width={previewWidth}
                bleed={PREVIEW_PADDING}
              />
            ) : null}
          </View>
          <Text
            style={[text.caption, contentError ? styles.errorText : null]}
            accessibilityRole={contentError ? 'alert' : undefined}
          >
            {contentError ?? MARKDOWN_HINT}
          </Text>
        </View>
      )}
      <CoverPicker
        value={cover}
        disabled={locked}
        error={thumbnailError}
        onChange={next => {
          edited(setCover)(next);
          setCoverError('');
        }}
      />
      <CategoryPicker
        selectedId={categoryId}
        initialCategoryName={initialCategoryName}
        error={categoryError}
        onSelect={category => {
          if (!locked) {
            edited(setCategoryId)(category.id);
          }
        }}
      />
      {generalError ? <Notice message={generalError} /> : null}
      {success ? <Notice message={success} tone="success" /> : null}
      <Button
        label={submitLabel}
        icon={submitIcon}
        onPress={handlePress}
        busy={submission.busy}
        disabled={disabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.lg },
  formHeader: {
    gap: 2,
    paddingTop: space.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ev.line,
  },
  contentInput: { minHeight: 190 },
  modeSwitch: { width: 184 },
  previewField: { gap: space.xs },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.xs,
  },
  labelGrow: { flexShrink: 1 },
  previewBox: {
    minHeight: 190,
    borderWidth: 1,
    borderColor: ev.controlBorder,
    borderRadius: 12,
    paddingHorizontal: PREVIEW_PADDING,
    paddingTop: 12,
    paddingBottom: 4,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  previewError: { borderColor: colors.danger },
  errorText: { color: colors.danger },
});
