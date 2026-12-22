import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { StatusBadge, type BadgeTone } from '../../design/Badge';
import { FilterChips } from '../../design/FilterChips';
import { FadeIn } from '../../design/Motion';
import { ev, radius, space, text } from '../../design/tokens';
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
const statusMeta: Record<
  ReportStatus,
  { label: string; tone: BadgeTone; icon: IconName }
> = {
  pending: { label: 'Chờ xử lý', tone: 'warning', icon: 'clock' },
  resolved: { label: 'Đã xử lý', tone: 'success', icon: 'check-circle' },
  dismissed: { label: 'Đã bỏ qua', tone: 'neutral', icon: 'minus-circle' },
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
          return (
            <View style={[styles.card, selected && styles.cardOpen]}>
              <View style={styles.topRow}>
                {meta ? (
                  <StatusBadge
                    label={meta.label}
                    tone={meta.tone}
                    icon={meta.icon}
                  />
                ) : (
                  <StatusBadge label={String(item.status)} />
                )}
                <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
              </View>
              <View style={styles.targetRow}>
                <Icon
                  name={
                    item.targetType === 'post' ? 'file-text' : 'message-circle'
                  }
                  size={18}
                  color={ev.accentDark}
                />
                <Text style={text.title}>
                  {item.targetType === 'post' ? 'Bài viết' : 'Bình luận'} #
                  {item.targetId}
                </Text>
              </View>
              <View style={styles.reason}>
                <Text style={styles.reasonText}>Lý do: {item.reason}</Text>
              </View>
              {item.reporterName && (
                <Text style={text.caption}>
                  Người báo cáo: {item.reporterName}
                </Text>
              )}
              <TextButton
                label={selected ? 'Thu gọn' : 'Xem chi tiết báo cáo'}
                icon={selected ? 'chevron-up' : 'chevron-down'}
                onPress={() => select(item)}
              />
              {selected && (
                <FadeIn style={styles.detail}>
                  {item.targetContent && (
                    <View style={styles.quote}>
                      <Text style={text.body}>
                        Nội dung: {item.targetContent}
                      </Text>
                    </View>
                  )}
                  {item.targetAuthorName && (
                    <Text style={text.caption}>
                      Tác giả: {item.targetAuthorName}
                    </Text>
                  )}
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
                          <TextButton
                            key={action}
                            label={labels[action]}
                            icon={actionIcons[action]}
                            tone={
                              action === 'dismiss'
                                ? 'muted'
                                : action.startsWith('delete')
                                ? 'danger'
                                : 'accent'
                            }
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
const styles = StyleSheet.create({
  rows: { gap: 0 },
  header: { gap: space.sm, paddingBottom: space.xs },
  errorBox: { gap: space.xxs },
  footer: { paddingVertical: space.md },
  card: {
    gap: space.xs,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  cardOpen: {},
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  time: { ...StyleSheet.flatten(text.caption), color: ev.soft },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  reason: {
    padding: space.sm,
    borderRadius: 10,
    backgroundColor: ev.neutralBg,
  },
  reasonText: {
    ...StyleSheet.flatten(text.body),
    fontSize: 15,
    lineHeight: 22,
    color: ev.muted,
  },
  detail: {
    gap: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ev.line,
    paddingTop: space.sm,
  },
  quote: {
    padding: space.sm,
    borderRadius: radius.md,
    backgroundColor: ev.subtleSurface,
    borderWidth: 1,
    borderColor: ev.hairline,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md },
});
