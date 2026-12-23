import React, { useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { CategoryCreatedUnsyncedError, categoryApi } from '../api/category.api';
import { errorMessage } from '../api/client';
import { uploadApi } from '../api/upload.api';
import { useSubmission } from '../hooks/useSubmission';
import { COMPACT_FONT_SCALE, ev, space, text } from '../design/tokens';
import { CategoryPicker } from './CategoryPicker';
import { CoverPicker, type Cover } from './CoverPicker';
import { SegmentedTabs, type SegmentOption } from './feed/SegmentedTabs';
import { PostContent } from './PostContent';
import { Avatar, Content, Icon, Notice } from './ui';
import { colors } from '../theme';

export interface PostFormValues {
  title: string;
  content: string;
  category_id: number;
  thumbnail: string | null;
}

interface Props {
  /** Title in the compose bar, e.g. "Bài viết mới". */
  heading: string;
  /** Full name of the submit action, read by VoiceOver ("Gửi bài chờ duyệt"). */
  submitLabel: string;
  /** Short visible label of the submit pill ("Đăng", "Lưu"). */
  submitShortLabel: string;
  /** "Hủy" in the compose bar; hidden when absent. */
  onCancel?: () => void;
  cancelHint?: string;
  /** Who is writing: shown as avatar and name beside the fields. */
  author?: { name: string; avatar?: string | null } | null;
  /** Notices above the composer (e.g. why a post was rejected). */
  banner?: ReactNode;
  /** One line under the composer (e.g. "Bài sẽ hiển thị sau khi Admin duyệt."). */
  footnote?: string;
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
  submitLabel,
  submitShortLabel,
  onCancel,
  cancelHint,
  author,
  banner,
  footnote,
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
    <View style={styles.modeSwitch} accessibilityLabel="Chế độ nội dung">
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
    <View style={styles.screen}>
      <ComposeHeader
        title={heading}
        onCancel={onCancel}
        cancelHint={cancelHint}
        action={
          <SubmitAction
            label={submitLabel}
            shortLabel={submitShortLabel}
            busy={submission.busy}
            disabled={disabled}
            onPress={handlePress}
          />
        }
      />
      <Content keyboard contentContainerStyle={styles.scroll}>
        {banner}
        <View style={styles.composer}>
          {author ? (
            <View style={styles.rail}>
              <Avatar name={author.name} uri={author.avatar} size={36} />
              <View style={styles.railLine} />
            </View>
          ) : null}
          <View style={styles.body}>
            {author ? (
              <Text style={styles.author} numberOfLines={1}>
                {author.name}
              </Text>
            ) : null}
            <ComposeField
              label="Tiêu đề *"
              placeholder="Tiêu đề bài viết"
              value={title}
              onChangeText={edited(setTitle)}
              editable={!locked}
              maxLength={200}
              error={titleError}
              helper={`${title.length}/200 ký tự`}
              style={styles.titleInput}
            />
            {contentMode === 'write' ? (
              <ComposeField
                label={resolvedContentLabel}
                helper={MARKDOWN_HINT}
                placeholder={
                  contentPlaceholder ??
                  (contentOptional
                    ? 'Nhập nội dung mới nếu muốn cập nhật (để trống để giữ nguyên nội dung cũ)'
                    : 'Bạn muốn chia sẻ điều gì? Hỗ trợ Markdown.')
                }
                value={content}
                onChangeText={edited(setContent)}
                editable={!locked}
                multiline
                // Fixed height: long content scrolls inside the field (with the
                // iOS scroll bar) instead of stretching the form.
                scrollEnabled
                style={styles.contentInput}
                error={contentError}
              />
            ) : (
              <View style={styles.previewField}>
                <View
                  style={[
                    styles.previewBox,
                    contentError ? styles.previewError : null,
                  ]}
                  onLayout={event =>
                    setPreviewWidth(
                      Math.max(
                        0,
                        event.nativeEvent.layout.width -
                          PREVIEW_PADDING * 2 -
                          2,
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
                      if (
                        !previewFlashed.current &&
                        height > CONTENT_BOX_HEIGHT
                      ) {
                        previewFlashed.current = true;
                        previewScroll.current?.flashScrollIndicators();
                      }
                    }}
                  >
                    {!content.trim() ? (
                      <Text style={text.caption}>
                        Chưa có nội dung để xem trước.
                      </Text>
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
                  style={[
                    styles.helper,
                    contentError ? styles.errorText : null,
                  ]}
                  accessibilityRole={contentError ? 'alert' : undefined}
                >
                  {contentError ?? MARKDOWN_HINT}
                </Text>
              </View>
            )}
            <View style={styles.toolbar}>
              <CoverPicker
                value={cover}
                disabled={locked}
                error={thumbnailError}
                onChange={next => {
                  edited(setCover)(next);
                  setCoverError('');
                }}
              />
              {modeSwitch}
            </View>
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
          </View>
        </View>
        {footnote ? (
          <View style={styles.footnote}>
            <Icon name="clock" size={16} color={ev.muted} />
            <Text style={styles.footnoteText}>{footnote}</Text>
          </View>
        ) : null}
      </Content>
    </View>
  );
}

/**
 * Compose bar: "Hủy" on the left, the title in the middle and the submit
 * pill on the right, like a native compose sheet.
 */
export function ComposeHeader({
  title,
  onCancel,
  cancelHint,
  action,
}: {
  title: string;
  onCancel?: () => void;
  cancelHint?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerSide}>
        {onCancel ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hủy"
            accessibilityHint={cancelHint}
            onPress={onCancel}
            hitSlop={8}
            style={({ pressed }) => [styles.cancel, pressed && styles.dim]}
          >
            <Text
              maxFontSizeMultiplier={COMPACT_FONT_SCALE}
              style={styles.cancelText}
            >
              Hủy
            </Text>
          </Pressable>
        ) : null}
      </View>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={COMPACT_FONT_SCALE}
        numberOfLines={1}
        style={styles.headerTitle}
      >
        {title}
      </Text>
      <View style={[styles.headerSide, styles.headerSideEnd]}>{action}</View>
    </View>
  );
}

/** The ink "Đăng" / "Lưu" pill; VoiceOver reads the full action name. */
export function SubmitAction({
  label,
  shortLabel,
  busy = false,
  disabled = false,
  onPress,
}: {
  label: string;
  shortLabel: string;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const inactive = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.submit,
        disabled && !busy && styles.submitDisabled,
        pressed && styles.dim,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={colors.surface} />
      ) : (
        <Text
          maxFontSizeMultiplier={COMPACT_FONT_SCALE}
          style={styles.submitText}
        >
          {shortLabel}
        </Text>
      )}
    </Pressable>
  );
}

/**
 * Borderless input in the compose column. The label is not drawn (the
 * placeholder and position say what the field is) but VoiceOver reads it;
 * an error or the helper sits right under the field.
 */
export function ComposeField({
  label,
  error,
  helper,
  ...props
}: TextInputProps & { label: string; error?: string; helper?: string }) {
  const spoken = label.replace(/\s*\*$/, '');
  const required = spoken !== label;
  return (
    <View style={styles.fieldWrap}>
      <TextInput
        {...props}
        accessibilityLabel={spoken}
        accessibilityHint={
          error ?? (required ? `Bắt buộc. ${helper ?? ''}`.trim() : helper)
        }
        placeholderTextColor={ev.soft}
        style={[
          styles.input,
          props.multiline && styles.multilineInput,
          props.editable === false && styles.readOnly,
          props.style,
        ]}
      />
      {error ? (
        <Text
          accessibilityRole="alert"
          style={[styles.helper, styles.errorText]}
        >
          {error}
        </Text>
      ) : helper ? (
        <Text style={styles.helper}>{helper}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
    backgroundColor: colors.surface,
  },
  headerSide: { width: 88, flexDirection: 'row', alignItems: 'center' },
  headerSideEnd: { justifyContent: 'flex-end' },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    color: ev.ink,
  },
  cancel: { minHeight: 44, justifyContent: 'center' },
  cancelText: { fontSize: 17, lineHeight: 22, color: ev.ink },
  dim: { opacity: 0.55 },
  submit: {
    minWidth: 64,
    height: 34,
    paddingHorizontal: 16,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ev.ink,
  },
  submitDisabled: { opacity: 0.35 },
  submitText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.surface,
  },
  scroll: { paddingTop: space.md, paddingBottom: space.xxl, gap: space.md },
  composer: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center', gap: 8 },
  railLine: {
    flex: 1,
    width: 2,
    borderRadius: 1,
    backgroundColor: ev.hairline,
  },
  body: { flex: 1, minWidth: 0, gap: space.md },
  author: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: ev.ink },
  fieldWrap: { gap: 4 },
  input: {
    padding: 0,
    fontSize: 16,
    lineHeight: 22,
    color: ev.ink,
  },
  titleInput: { fontSize: 19, lineHeight: 25, fontWeight: '700' },
  multilineInput: { textAlignVertical: 'top' },
  readOnly: { opacity: 0.5 },
  helper: { fontSize: 13, lineHeight: 18, color: ev.muted },
  contentInput: { height: CONTENT_BOX_HEIGHT, minHeight: CONTENT_BOX_HEIGHT },
  modeSwitch: { width: 184 },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  previewField: { gap: 4 },
  previewBox: {
    height: CONTENT_BOX_HEIGHT,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#D1D1D6',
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
  footnote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ev.hairline,
  },
  footnoteText: { flex: 1, fontSize: 13, lineHeight: 18, color: ev.muted },
});
