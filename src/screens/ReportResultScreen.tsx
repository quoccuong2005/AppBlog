import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { errorMessage, statusOf } from '../api/client';
import { notificationsApi, type ReportResult } from '../api/notifications.api';
import { Content, Notice, Screen, shared, TextButton } from '../components/ui';
import type { RootStackParams } from '../navigation/types';
import { colors, type } from '../theme';

export function ReportResultScreen({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParams, 'ReportResult'>) {
  const { notificationId, reportId, message, notifiedAt } = route.params;
  const [details, setDetails] = useState<ReportResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    setError('');
    notificationsApi.target(notificationId, request.signal)
      .then(target => {
        if (request.signal.aborted) return;
        if (target.kind === 'report') setDetails(target);
      })
      .catch(failure => {
        if (!request.signal.aborted && statusOf(failure) !== 404) {
          setError(errorMessage(failure));
        }
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
    return () => request.abort();
  }, [notificationId, attempt]);

  const id = details?.report_id ?? reportId;
  const date = notifiedAt ? new Date(notifiedAt) : null;
  const status = details?.status === 'resolved' ? 'Đã xử lý'
    : details?.status === 'dismissed' ? 'Đã bỏ qua' : null;
  return (
    <Screen title="Kết quả báo cáo" back={navigation.goBack} bottom>
      <Content>
        <View style={[shared.card, styles.card]}>
          <Text accessibilityRole="header" style={type.heading}>
            {id ? `Báo cáo #${id}` : 'Kết quả báo cáo'}
          </Text>
          {date && !Number.isNaN(date.valueOf()) && (
            <Text style={type.small}>{date.toLocaleString('vi-VN')}</Text>
          )}
          {status && <Text style={type.title}>{status}</Text>}
          {details?.target_type && (
            <Text style={type.muted}>
              {details.target_type === 'post' ? 'Đối tượng: Bài viết' : 'Đối tượng: Bình luận'}
            </Text>
          )}
          <Text style={type.body}>
            {details?.reason ? `Lý do: ${details.reason}` : message}
          </Text>
          {loading && (
            <ActivityIndicator accessibilityLabel="Đang tải kết quả báo cáo" color={colors.accent} />
          )}
          {error !== '' && (
            <>
              <Notice message={error} />
              <TextButton label="Thử lại" onPress={() => setAttempt(value => value + 1)} />
            </>
          )}
        </View>
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, marginTop: 16 },
});
