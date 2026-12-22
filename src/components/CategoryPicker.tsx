import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CategoryCreatedUnsyncedError,
  categoryApi,
  categoryNameKey,
} from '../api/category.api';
import { errorMessage, statusOf } from '../api/client';
import type { Category } from '../api/content.models';
import { useSubmission } from '../hooks/useSubmission';
import { SkeletonBlock, SkeletonGroup } from '../design/Skeleton';
import { COMPACT_FONT_SCALE, ev, radius, space, text } from '../design/tokens';
import { Button, EmptyState, Field, Icon, Notice, TextButton } from './ui';

interface Props {
  selectedId: number | null;
  /** Inline validation message (e.g. no category chosen). */
  error?: string;
  initialCategoryName?: string;
  onSelect: (category: Category) => void;
}

export function CategoryPicker({
  selectedId,
  initialCategoryName,
  onSelect,
  error: validationError,
}: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [success, setSuccess] = useState('');
  // Name saved by POST but not yet confirmed by GET (never re-POSTed).
  const [unsyncedName, setUnsyncedName] = useState('');
  const request = useRef<AbortController | null>(null);
  const create = useSubmission();

  const reload = useCallback(async (): Promise<Category[]> => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    try {
      const list = await categoryApi.list(controller.signal);
      if (!controller.signal.aborted) {
        setCategories(list);
      }
      return list;
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(errorMessage(failure));
      }
      return [];
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    reload();
    return () => request.current?.abort();
  }, [reload]);

  useEffect(() => {
    if (
      selectedId !== null ||
      !initialCategoryName ||
      categories.length === 0
    ) {
      return;
    }
    const target = initialCategoryName.trim().toLowerCase();
    const matched = categories.find(
      item => item.name.trim().toLowerCase() === target,
    );
    if (matched) {
      onSelect(matched);
    }
  }, [categories, initialCategoryName, onSelect, selectedId]);

  function addCategory() {
    create.submit(async () => {
      const name = newName.trim();
      if (!name || name.length > 100) {
        throw new Error('Tên danh mục cần từ 1 đến 100 ký tự.');
      }
      setSuccess('');
      setUnsyncedName('');
      const key = categoryNameKey(name);
      let created;
      try {
        // One POST only; the adapter re-reads the list with GET.
        created = await categoryApi.create(name);
      } catch (failure) {
        if (failure instanceof CategoryCreatedUnsyncedError) {
          // Saved on the server: clear the input so it is not submitted again.
          setNewName('');
          setUnsyncedName(name);
          throw failure;
        }
        if (statusOf(failure) === 409) {
          const refreshed = await reload();
          const existing =
            refreshed.find(item => categoryNameKey(item.name) === key) ??
            categories.find(item => categoryNameKey(item.name) === key);
          if (existing) {
            onSelect(existing);
            setNewName('');
            setCreating(false);
            setSuccess(
              `Danh mục "${existing.name}" đã có sẵn và đã được chọn.`,
            );
            return;
          }
          throw new Error(
            'Danh mục này đã tồn tại. Hãy tải lại và chọn trong danh sách.',
          );
        }
        throw failure;
      }
      const { category, categories: fresh } = created;
      setCategories(
        previous =>
          fresh ??
          (previous.some(item => item.id === category.id)
            ? previous
            : [...previous, category]),
      );
      setError('');
      onSelect(category);
      setNewName('');
      setCreating(false);
      setSuccess(`Đã tạo và chọn danh mục "${category.name}".`);
    });
  }

  const selectedCategory =
    categories.find(item => item.id === selectedId) ?? null;

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <View style={styles.headingText}>
          <Text style={text.label}>Danh mục *</Text>
          <Text style={text.caption}>
            {selectedCategory
              ? `Đang chọn: ${selectedCategory.name}`
              : 'Chọn chủ đề phù hợp cho bài viết'}
          </Text>
        </View>
        <TextButton
          label={creating ? 'Đóng' : 'Tạo mới'}
          icon={creating ? 'x' : 'plus'}
          onPress={() => {
            setCreating(value => !value);
            create.setError('');
            setSuccess('');
            setUnsyncedName('');
          }}
        />
      </View>
      {loading && categories.length === 0 && (
        <SkeletonGroup label="Đang tải danh mục" style={styles.options}>
          {[88, 112, 72, 96].map(width => (
            <SkeletonBlock
              key={width}
              width={width}
              height={40}
              round={radius.pill}
            />
          ))}
        </SkeletonGroup>
      )}
      {error ? (
        <>
          <Notice message={error} />
          <TextButton
            label="Tải lại danh mục"
            icon="refresh-cw"
            onPress={reload}
          />
        </>
      ) : null}
      {!loading && !error && categories.length === 0 && (
        <EmptyState
          icon="grid"
          title="Chưa có danh mục"
          detail="Tạo danh mục đầu tiên cho bài viết của bạn."
        />
      )}
      {categories.length > 0 && (
        <View style={styles.options} accessibilityLabel="Danh sách danh mục">
          {categories.map(category => {
            const selected = selectedId === category.id;
            return (
              <Pressable
                key={category.id}
                accessibilityRole="button"
                accessibilityLabel={`Chọn danh mục ${category.name}`}
                accessibilityState={{ selected }}
                onPress={() => onSelect(category)}
                style={({ pressed }) => [
                  styles.option,
                  selected && styles.selected,
                  !!validationError && !selected && styles.optionError,
                  pressed && styles.pressed,
                ]}
              >
                {selected && (
                  <Icon name="check" size={15} color={ev.onSelected} />
                )}
                <Text
                  maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                  style={[styles.optionText, selected && styles.selectedText]}
                >
                  {category.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {validationError ? (
        <View style={styles.inlineError}>
          <Icon name="alert-circle" size={16} color={ev.danger} />
          <Text style={styles.inlineErrorText}>{validationError}</Text>
        </View>
      ) : null}
      {success !== '' && <Notice message={success} tone="success" />}
      {creating && (
        <View style={styles.createBox}>
          <Field
            label="Tên danh mục mới"
            placeholder="Ví dụ: Du lịch"
            value={newName}
            onChangeText={setNewName}
            maxLength={101}
            editable={!create.busy}
            onSubmitEditing={addCategory}
          />
          {create.error && <Notice message={create.error} />}
          {unsyncedName !== '' && (
            <TextButton
              label="Tải lại danh mục"
              icon="refresh-cw"
              onPress={async () => {
                const list = await reload();
                const key = categoryNameKey(unsyncedName);
                const match = list.find(
                  item => categoryNameKey(item.name) === key,
                );
                if (match) {
                  onSelect(match);
                  setUnsyncedName('');
                  create.setError('');
                  setCreating(false);
                  setSuccess(`Đã tạo và chọn danh mục "${match.name}".`);
                }
              }}
            />
          )}
          <Button
            label="Lưu danh mục"
            icon="plus"
            variant="secondary"
            onPress={addCategory}
            busy={create.busy}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  headingText: { flex: 1, gap: 2 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  option: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: ev.neutralBg,
    backgroundColor: ev.neutralBg,
    borderRadius: 8,
    paddingHorizontal: space.sm,
  },
  optionError: { borderColor: ev.danger },
  pressed: { opacity: 0.7 },
  selected: { borderColor: ev.ink, backgroundColor: ev.ink },
  optionText: {
    color: ev.ink,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  selectedText: { color: ev.onSelected },
  inlineError: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  inlineErrorText: {
    ...StyleSheet.flatten(text.caption),
    color: ev.danger,
    flex: 1,
  },
  createBox: {
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: ev.hairline,
    backgroundColor: ev.subtleSurface,
  },
});
