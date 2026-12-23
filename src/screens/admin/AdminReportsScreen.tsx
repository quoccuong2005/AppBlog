import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { adminReportApi } from '../../api/adminReport.api';
import {
  actionsForReport,
  type AdminReport,
  type ReportStatus,
  type ResolveAction,
} from '../../api/adminReport.models';
import { useAuth } from '../../auth/AuthContext';
import { LoadingRows } from '../../components/LoadingRows';
import {
  EmptyState,
  Field,
  Icon,
  Notice,
  ScreenBody,
  shared,
  TextButton,
  type IconName,
} from '../../components/ui';
import { FilterChips } from '../../design/FilterChips';
import { FadeIn } from '../../design/Motion';
import { ev, space, text } from '../../design/tokens';
import { usePagedList } from '../../hooks/usePagedList';
import { useSubmission } from '../../hooks/useSubmission';
import { colors, spacing } from '../../theme';
import { timeAgo } from '../../utils/postFormat';
import type { EmbeddedModerationProps } from './moderationTypes';

type Filter = ReportStatus | 'all';
const filters: Array<{ key: Filter; label: string }> = [
  { key: 'pending', label: 'Chờ xử lý' },
  { key: 'resolved', label: 'Đã xử lý' },
  { key: 'dismissed', label: 'Đã bỏ qua' },
  { key: 'all', label: 'Tất cả' },
];
// Status is a coloured dot plus its name, so colour is never the only cue.
const statusMeta: Record<ReportStatus, { label: string; color: string }> = {
  pending: { label: 'Chờ xử lý', color: colors.amber },
  resolved: { label: 'Đã xử lý', color: colors.success },
  dismissed: { label: 'Đã bỏ qua', color: ev.muted },
};
const labels: Record<ResolveAction, string> = {
  dismiss: 'Bỏ qua báo cáo',
  hide_post: 'Ẩn bài viết',
  delete_post: 'Xóa bài viết',
  hide_comment: 'Ẩn bình luận',
  delete_comment: 'Xóa bình luận',
};
const actionIcons: Record<ResolveAction, IconName> = {
  dismiss: 'x',
  hide_post: 'eye-off',
  delete_post: 'trash-2',
  hide_comment: 'eye-off',
  delete_comment: 'trash-2',
};

/** Readable local time for an ISO timestamp; unknown formats are shown as-is. */
function resolvedTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? value
    : date.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

export function AdminReportsScreen({
  embedded = false,
  onChanged,
}: EmbeddedModerationProps = {}) {
  const { state } = useAuth();
  const isAdmin = state.user?.role === 'admin';
  const [filter, setFilter] = useState<Filter>('pending');
  const filterRef = useRef(filter);
  filterRef.current = filter;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const listLoader = useCallback(
    (page: number, limit: number, query: string, signal: AbortSignal) =>
      isAdmin
        ? adminReportApi.list(page, limit, query, signal)
        : Promise.resolve({ items: [], hasNext: false }),
    [isAdmin],
  );
  const list = usePagedList(listLoader, filter);
  const mutation = useSubmission();
  const select = (report: AdminReport) => {
    const id = String(report.id);
    setSelectedId(current => (current === id ? null : id));
    setNote(report.adminNote ?? '');
  };
  const resolve = (report: AdminReport, action: ResolveAction) => {
    const run = () =>
      mutation.submit(async () => {
        await adminReportApi.resolve(report.id, {
          action,
          ...(note.trim() ? { admin_note: note.trim() } : {}),
        });
        setSelectedId(null);
        onChanged?.();
        if (filterRef.current === filter) await list.reload();
      });
    if (action === 'dismiss') {
      run();
      return;
    }
    Alert.alert(
      labels[action],
      `Xác nhận ${labels[action].toLowerCase()} cho báo cáo #${report.id}?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận',
          style: action.startsWith('delete') ? 'destructive' : 'default',
          onPress: run,
        },
      ],
    );
  };

  if (!isAdmin)
    return (
      <ScreenBody embedded={embedded} title="Quản lý báo cáo" bottom>
        <EmptyState icon="slash" title="Không có quyền truy cập" />
      </ScreenBody>
    );
  return (
    <ScreenBody embedded={embedded} title="Quản lý báo cáo" bottom>
      <FlatList
        data={list.items}
        style={shared.contentWidth}
        contentContainerStyle={[shared.list, styles.rows]}
        keyExtractor={item => String(item.id)}
        refreshing={list.mode === 'refreshing'}
        onRefresh={list.reload}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.header}>
            <FilterChips
              options={filters}
              value={filter}
              accessibilityLabel="Lọc theo trạng thái báo cáo"
              bleed={spacing.gutter}
              onChange={key => {
                setFilter(key);
                setSelectedId(null);
              }}
            />
            {list.error && (
              <View style={styles.errorBox}>
                <Notice message={list.error} />
                <TextButton
                  label="Thử lại báo cáo"
                  icon="refresh-cw"
                  onPress={list.retry}
                />
              </View>
            )}
            {mutation.error && <Notice message={mutation.error} />}
          </View>
        }
        ListEmptyComponent={
          list.mode === 'loading' ? (
            <LoadingRows />
          ) : list.error ? undefined : (
            <EmptyState
              icon="flag"
              title="Không có báo cáo"
              detail={
                filter === 'pending'
                  ? 'Mọi báo cáo đã được xử lý.'
                  : 'Không có báo cáo nào ở trạng thái này.'
              }
            />
          )
        }
        ListFooterComponent={
          list.mode === 'more' ? (
            <ActivityIndicator color={colors.accent} style={styles.footer} />
          ) : list.failedMode === 'more' ? (
            <TextButton
              label="Thử tải thêm báo cáo"
              icon="refresh-cw"
              onPress={list.retryMore}
            />
          ) : undefined
        }
        renderItem={({ item }) => {
          const selected = selectedId === String(item.id);
          const meta = statusMeta[item.status];
          const target = item.targetType === 'post' ? 'bài viết' : 'bình luận';
          const time = timeAgo(item.createdAt);
          return (
            <View style={styles.card}>
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: meta?.color ?? ev.muted },
                  ]}
                />
                <Text style={styles.status}>
                  {meta?.label ?? String(item.status)}
                </Text>
                {time ? <Text style={styles.time}>{time}</Text> : null}
              </View>
              <Text style={styles.byline}>
                {item.reporterName ? (
                  <>
                    <Text style={styles.strong}>{item.reporterName}</Text>
                    {` báo cáo ${target}`}
                  </>
                ) : (
                  `Báo cáo ${target}`
                )}
              </Text>
              <View style={styles.quote}>
                <Text style={styles.quoteMeta} numberOfLines={1}>
                  {item.targetAuthorName
                    ? `${item.targetAuthorName} · ${target} #${item.targetId}`
                    : `${
                        item.targetType === 'post' ? 'Bài viết' : 'Bình luận'
                      } #${item.targetId}`}
                </Text>
                {item.targetContent ? (
                  <Text
                    style={styles.quoteText}
                    numberOfLines={selected ? undefined : 3}
                  >
                    {item.targetContent}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.reason}>
                <Text style={styles.reasonLabel}>Lý do: </Text>
                {item.reason}
              </Text>
              {item.status === 'pending' ? (
                <RowButton
                  label={selected ? 'Thu gọn' : 'Xử lý báo cáo'}
                  filled={!selected}
                  onPress={() => select(item)}
                />
              ) : (
                <TextButton
                  label={selected ? 'Thu gọn' : 'Xem chi tiết báo cáo'}
                  icon={selected ? 'chevron-up' : 'chevron-down'}
                  onPress={() => select(item)}
                />
              )}
              {selected && (
                <FadeIn style={styles.detail}>
                  {item.reporterId !== null && (
                    <Text style={text.caption}>
                      ID người báo cáo: {item.reporterId}
                    </Text>
                  )}
                  {item.resolvedAt && (
                    <Text style={text.caption}>
                      Xử lý lúc: {resolvedTime(item.resolvedAt)}
                    </Text>
                  )}
                  {item.status === 'pending' ? (
                    <>
                      <Field
                        label="Ghi chú quản trị (tùy chọn)"
                        value={note}
                        onChangeText={setNote}
                        multiline
                        maxLength={500}
                        editable={!mutation.busy}
                      />
                      <View style={styles.actions}>
                        {actionsForReport(item.targetType).map(action => (
                          <RowButton
                            key={action}
                            label={labels[action]}
                            icon={actionIcons[action]}
                            danger={action.startsWith('delete')}
                            disabled={mutation.busy}
                            onPress={() => resolve(item, action)}
                          />
                        ))}
                      </View>
                    </>
                  ) : item.adminNote ? (
                    <Text style={text.caption}>Ghi chú: {item.adminNote}</Text>
                  ) : null}
                </FadeIn>
              )}
            </View>
          );
        }}
      />
    </ScreenBody>
  );
}
/** Outlined row action; `filled` for the one main action of a row. */
function RowButton({
  label,
  icon,
  filled = false,
  danger = false,
  disabled = false,
  onPress,
}: {
  label: string;
  icon?: IconName;
  filled?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const color = filled ? colors.surface : danger ? colors.danger : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        filled && styles.buttonFilled,
        (pressed || disabled) && styles.dim,
      ]}
    >
      {icon && <Icon name={icon} size={16} color={color} />}
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 0 },
  header: { gap: space.sm, paddingBottom: space.xs },
  errorBox: { gap: space.xxs },
  footer: { paddingVertical: space.md },
  card: {
    gap: 6,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  status: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: ev.ink },
  time: { fontSize: 13, lineHeight: 18, color: ev.muted, marginLeft: 2 },
  byline: { fontSize: 15, lineHeight: 20, color: ev.ink },
  strong: { fontWeight: '600' },
  quote: {
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#D1D1D6',
  },
  quoteMeta: { fontSize: 13, lineHeight: 18, color: ev.muted },
  quoteText: { fontSize: 16, lineHeight: 21, fontWeight: '600', color: ev.ink },
  reason: { fontSize: 15, lineHeight: 20, color: ev.ink },
  reasonLabel: { color: ev.muted },
  detail: {
    gap: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ev.line,
    paddingTop: space.sm,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  button: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D1D6',
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  buttonFilled: { backgroundColor: colors.ink, borderColor: colors.ink },
  buttonText: { fontSize: 15, fontWeight: '700' },
  dim: { opacity: 0.55 },
});
