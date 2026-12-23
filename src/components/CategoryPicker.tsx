import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  categoryApi,
  categoryNameKey,
  isListedCategory,
} from '../api/category.api';
import { errorMessage } from '../api/client';
import type { Category } from '../api/content.models';
import { SkeletonBlock, SkeletonGroup } from '../design/Skeleton';
import { COMPACT_FONT_SCALE, ev, radius, space, text } from '../design/tokens';
import { Button, EmptyState, Field, Icon, Notice, TextButton } from './ui';

interface Props {
  selectedId: number | null;
  /** New category name sent together with the post (not created yet). */
  proposedName?: string | null;
  /** Inline validation message (e.g. no category chosen). */
  error?: string;
  initialCategoryName?: string;
  disabled?: boolean;
  onSelect: (category: Category) => void;
  /** Proposes a new name, or clears the proposal with null. */
  onPropose: (name: string | null) => void;
}

export const PROPOSAL_HINT =
  'Danh mục mới chỉ hiện cho mọi người sau khi Admin duyệt bài viết này.';

export function CategoryPicker({
  selectedId,
  proposedName = null,
  initialCategoryName,
  disabled = false,
  onSelect,
  onPropose,
  error: validationError,
}: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [proposing, setProposing] = useState(false);
  const [nameError, setNameError] = useState('');
  const [notice, setNotice] = useState('');
  const request = useRef<AbortController | null>(null);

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

  // Only categories with an approved post are offered; the current one stays
  // visible (e.g. a pending post being edited).
  const visible = categories.filter(
    item => isListedCategory(item) || item.id === selectedId,
  );

  function propose() {
    const name = newName.trim().replace(/\s+/g, ' ');
    if (!name || name.length > 100) {
      setNameError('Tên danh mục cần từ 1 đến 100 ký tự.');
      return;
    }
    setNameError('');
    const key = categoryNameKey(name);
    const listed = visible.find(item => categoryNameKey(item.name) === key);
    if (listed) {
      onSelect(listed);
      setNotice(`Danh mục "${listed.name}" đã có sẵn và đã được chọn.`);
    } else {
      onPropose(name);
      setNotice('');
    }
    setNewName('');
    setProposing(false);
  }

  const selectedCategory =
    categories.find(item => item.id === selectedId) ?? null;
  const caption = proposedName
    ? `Đề xuất: ${proposedName} (chờ Admin duyệt)`
    : selectedCategory
    ? `Đang chọn: ${selectedCategory.name}`
    : 'Chọn chủ đề phù hợp cho bài viết';

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <View style={styles.headingText}>
          <Text style={styles.heading}>Danh mục *</Text>
          <Text style={styles.caption}>{caption}</Text>
        </View>
        <TextButton
          label={proposing ? 'Đóng' : 'Đề xuất mới'}
          icon={proposing ? 'x' : 'plus'}
          disabled={disabled}
          onPress={() => {
            setProposing(value => !value);
            setNameError('');
            setNotice('');
          }}
        />
      </View>
      {loading && categories.length === 0 && (
        <SkeletonGroup label="Đang tải danh mục" style={styles.options}>
          {[88, 112, 72, 96].map(width => (
            <SkeletonBlock
              key={width}
              width={width}
              height={34}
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
      {!loading && !error && visible.length === 0 && !proposedName && (
        <EmptyState
          icon="grid"
          title="Chưa có danh mục"
          detail="Đề xuất danh mục đầu tiên cho bài viết của bạn."
        />
      )}
      {(visible.length > 0 || proposedName) && (
        <View style={styles.options} accessibilityLabel="Danh sách danh mục">
          {visible.map(category => {
            const selected = !proposedName && selectedId === category.id;
            return (
              <Pressable
                key={category.id}
                accessibilityRole="button"
                accessibilityLabel={`Chọn danh mục ${category.name}`}
                accessibilityState={{ selected, disabled }}
                disabled={disabled}
                onPress={() => {
                  setNotice('');
                  onSelect(category);
                }}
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
          {proposedName ? (
            <View
              style={[styles.option, styles.selected, styles.proposal]}
              accessible
              accessibilityLabel={`Danh mục đề xuất ${proposedName}, chờ Admin duyệt`}
              accessibilityState={{ selected: true }}
            >
              <Icon name="check" size={15} color={ev.onSelected} />
              <Text
                maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                style={[styles.optionText, styles.selectedText]}
              >
                {`Mới: ${proposedName}`}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Bỏ danh mục đề xuất"
                hitSlop={10}
                disabled={disabled}
                onPress={() => onPropose(null)}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Icon name="x" size={15} color={ev.onSelected} />
              </Pressable>
            </View>
          ) : null}
        </View>
      )}
      {proposedName ? <Text style={text.caption}>{PROPOSAL_HINT}</Text> : null}
      {validationError ? (
        <View style={styles.inlineError}>
          <Icon name="alert-circle" size={16} color={ev.danger} />
          <Text style={styles.inlineErrorText}>{validationError}</Text>
        </View>
      ) : null}
      {notice !== '' && <Notice message={notice} tone="success" />}
      {proposing && (
        <View style={styles.createBox}>
          <Field
            label="Tên danh mục mới"
            placeholder="Ví dụ: Du lịch"
            value={newName}
            onChangeText={value => {
              setNewName(value);
              setNameError('');
            }}
            maxLength={101}
            editable={!disabled}
            onSubmitEditing={propose}
            error={nameError || undefined}
          />
          <Text style={text.caption}>{PROPOSAL_HINT}</Text>
          <Button
            label="Dùng tên này"
            icon="plus"
            variant="secondary"
            onPress={propose}
            disabled={disabled}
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
  heading: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: ev.muted },
  caption: { fontSize: 13, lineHeight: 18, color: ev.muted },
  // Pills like the Home category strip: filled ink when selected.
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  option: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#D1D1D6',
    backgroundColor: ev.surface,
    borderRadius: 17,
    paddingHorizontal: 14,
  },
  optionError: { borderColor: ev.danger },
  pressed: { opacity: 0.7 },
  selected: { borderColor: ev.ink, backgroundColor: ev.ink },
  optionText: {
    color: ev.ink,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  selectedText: { color: ev.onSelected },
  proposal: { paddingRight: space.xs },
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
    backgroundColor: ev.subtleSurface,
  },
});
