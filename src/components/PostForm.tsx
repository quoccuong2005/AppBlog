import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSubmission } from '../hooks/useSubmission';
import { colors, type } from '../theme';
import { CategoryPicker } from './CategoryPicker';
import { Button, Field, Notice, shared, type IconName } from './ui';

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

function validThumbnail(value: string) {
  return /^https?:\/\/[^\s/?#]+(?::\d+)?(?:[/?#][^\s]*)?$/i.test(value);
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
  const [thumbnail, setThumbnail] = useState(initialValues?.thumbnail ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(
    initialValues?.category_id ?? null,
  );
  const [success, setSuccess] = useState('');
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

  function handlePress() {
    if (disabled) {
      return;
    }
    submission.submit(async () => {
      setSuccess('');
      const trimmedTitle = title.trim();
      const trimmedContent = content.trim();
      const trimmedThumbnail = thumbnail.trim();
      if (!trimmedTitle) {
        throw new Error('Vui lòng nhập tiêu đề bài viết.');
      }
      if (!contentOptional && !trimmedContent) {
        throw new Error('Vui lòng nhập nội dung bài viết.');
      }
      if (!categoryOptional && !categoryId) {
        throw new Error('Vui lòng chọn danh mục.');
      }
      if (trimmedThumbnail && !validThumbnail(trimmedThumbnail)) {
        throw new Error('Ảnh bìa phải là URL HTTP hoặc HTTPS hợp lệ.');
      }
      const message = await onSubmit({
        title: trimmedTitle,
        content: trimmedContent,
        category_id: categoryId ?? 0,
        thumbnail: trimmedThumbnail || null,
      });
      setSuccess(message);
      if (resetOnSuccess) {
        setTitle('');
        setContent('');
        setThumbnail('');
        setCategoryId(null);
      }
    });
  }

  return (
    <View style={[shared.card, styles.form]}>
      <View style={styles.formHeader}>
        <Text style={type.heading}>{heading}</Text>
        <Text style={type.small}>{subtitle}</Text>
      </View>
      <Field
        label="Tiêu đề *"
        placeholder="Đặt một tiêu đề hấp dẫn"
        value={title}
        onChangeText={edited(setTitle)}
        editable={!locked}
        maxLength={200}
      />
      <Field
        label={
          contentLabel ??
          (contentOptional
            ? 'Nội dung bài viết (tùy chọn cập nhật)'
            : 'Nội dung *')
        }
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
      />
      <Field
        label="URL ảnh bìa"
        placeholder="https://example.com/cover.jpg"
        value={thumbnail}
        onChangeText={edited(setThumbnail)}
        editable={!locked}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <CategoryPicker
        selectedId={categoryId}
        initialCategoryName={initialCategoryName}
        onSelect={category => {
          if (!locked) {
            edited(setCategoryId)(category.id);
          }
        }}
      />
      {submission.error && <Notice message={submission.error} />}
      {success && <Notice message={success} tone="success" />}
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
  form: { gap: 20, borderColor: colors.line },
  formHeader: { gap: 5 },
  contentInput: { minHeight: 190 },
});
