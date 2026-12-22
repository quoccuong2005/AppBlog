import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CategoryCreatedUnsyncedError,
  categoryApi,
  categoryNameKey,
} from '../api/category.api';
import { errorMessage, statusOf } from '../api/client';
import type { Category } from '../api/content.models';
import { useSubmission } from '../hooks/useSubmission';
import { colors, type } from '../theme';
import { Button, EmptyState, Field, Notice, TextButton } from './ui';

interface Props {
  selectedId: number | null;
  initialCategoryName?: string;
  onSelect: (category: Category) => void;
}

export function CategoryPicker({
  selectedId,
  initialCategoryName,
  onSelect,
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
    if (selectedId !== null || !initialCategoryName || categories.length === 0) {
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
            setSuccess(`Danh mục "${existing.name}" đã có sẵn và đã được chọn.`);
            return;
          }
          throw new Error('Danh mục này đã tồn tại. Hãy tải lại và chọn trong danh sách.');
        }
        throw failure;
      }
      const {category, categories: fresh} = created;
      setCategories(previous =>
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

  const selectedCategory = categories.find(item => item.id === selectedId) ?? null;

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <View style={styles.headingText}>
          <Text style={type.label}>Danh mục *</Text>
          <Text style={type.small}>
            {selectedCategory
              ? `Đang chọn: ${selectedCategory.name}`
              : 'Chọn chủ đề phù hợp cho bài viết'}
          </Text>
        </View>
        <TextButton
          label={creating ? 'Đóng' : 'Tạo mới'}
          onPress={() => {
            setCreating(value => !value);
            create.setError('');
            setSuccess('');
            setUnsyncedName('');
          }}
        />
      </View>
      {loading && <ActivityIndicator accessibilityLabel="Đang tải danh mục" color={colors.accent} />}
      {error && (
        <>
          <Notice message={error} />
          <TextButton label="Tải lại danh mục" onPress={reload} />
        </>
      )}
      {!loading && !error && categories.length === 0 && (
        <EmptyState icon="grid" title="Chưa có danh mục" detail="Tạo danh mục đầu tiên cho bài viết của bạn." />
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
                style={[styles.option, selected && styles.selected]}
              >
                <Text style={[styles.optionText, selected && styles.selectedText]}>{category.name}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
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
              onPress={async () => {
                const list = await reload();
                const key = categoryNameKey(unsyncedName);
                const match = list.find(item => categoryNameKey(item.name) === key);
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
          <Button label="Lưu danh mục" icon="plus" onPress={addCategory} busy={create.busy} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headingText: { flex: 1, gap: 3 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 15, paddingVertical: 10 },
  selected: { borderColor: colors.accent, backgroundColor: colors.lavender },
  optionText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  selectedText: { color: colors.accentDark },
  createBox: { gap: 12, backgroundColor: colors.violetWash, borderRadius: 18, padding: 15 },
});
