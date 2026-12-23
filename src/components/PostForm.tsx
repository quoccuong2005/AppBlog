import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CategoryCreatedUnsyncedError, categoryApi } from '../api/category.api';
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
/** Ô Soạn và Xem trước cao bằng nhau, nội dung dài thì cuộn bên trong. */
const CONTENT_BOX_HEIGHT = 260;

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
  /** New category name: created only together with the post, never on its own. */
  const [proposedCategory, setProposedCategory] = useState<string | null>(null);
  const [success, setSuccess] = useState('');
  const [contentMode, setContentMode] = useState<ContentMode>('write');
  const [previewWidth, setPreviewWidth] = useState(0);
  const previewScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const previewFlashed = useRef(false);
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

  /**
   * Turns a proposed name into a category id right before the post is sent.
   * The row stays hidden (no approved post) until Admin approves the post.
   */
  async function resolveProposal(name: string): Promise<number> {
    try {
      return (await categoryApi.ensure(name)).id;
    } catch (failure) {
      if (failure instanceof CategoryCreatedUnsyncedError) {
        throw new Error(
          `Đã lưu tên danh mục "${name}" nhưng chưa xác nhận được. Hãy bấm gửi lại, danh mục sẽ không bị tạo trùng.`,
        );
      }
      throw failure;
    }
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
      if (!categoryOptional && !categoryId && !proposedCategory) {
        throw new Error(CATEGORY_REQUIRED);
      }
      const ready = readyThumbnail();
      // Only await when an upload is needed, so a plain submit starts synchronously.
      const thumbnail = ready === undefined ? await uploadCover() : ready;
      const resolvedCategoryId = proposedCategory
        ? await resolveProposal(proposedCategory)
        : categoryId;
      const message = await onSubmit({
        title: trimmedTitle,
        content: trimmedContent,
        category_id: resolvedCategoryId ?? 0,
        thumbnail,
      });
      setSuccess(message);
      if (resetOnSuccess) {
        setTitle('');
        setContent('');
        setCover(null);
        setCategoryId(null);
        setProposedCategory(null);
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
        onChange={mode => {
          previewFlashed.current = false;
          setContentMode(mode);
        }}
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
          // Fixed height: long content scrolls inside the field (with the iOS
          // scroll bar) instead of stretching the form.
          scrollEnabled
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
            <ScrollView
              ref={previewScroll}
              nestedScrollEnabled
              showsVerticalScrollIndicator
              accessibilityLabel="Xem trước nội dung"
              contentContainerStyle={styles.previewContent}
              onContentSizeChange={(_w, height) => {
                // Nội dung dài hơn ô: nháy thanh cuộn một lần để báo là cuộn được.
                if (!previewFlashed.current && height > CONTENT_BOX_HEIGHT) {
                  previewFlashed.current = true;
                  previewScroll.current?.flashScrollIndicators();
                }
              }}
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
            </ScrollView>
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
        proposedName={proposedCategory}
        initialCategoryName={initialCategoryName}
        error={categoryError}
        disabled={locked}
        onSelect={category => {
          if (!locked) {
            setProposedCategory(null);
            edited(setCategoryId)(category.id);
          }
        }}
        onPropose={name => {
          if (!locked) {
            edited(setProposedCategory)(name);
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
  contentInput: { height: CONTENT_BOX_HEIGHT, minHeight: CONTENT_BOX_HEIGHT },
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
    height: CONTENT_BOX_HEIGHT,
    borderWidth: 1,
    borderColor: ev.controlBorder,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  previewContent: {
    paddingHorizontal: PREVIEW_PADDING,
    paddingTop: 12,
    paddingBottom: 4,
  },
  previewError: { borderColor: colors.danger },
  errorText: { color: colors.danger },
});
