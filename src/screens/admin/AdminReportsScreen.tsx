import React, {useCallback, useRef, useState} from 'react';
import {ActivityIndicator, Alert, FlatList, StyleSheet, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {adminReportApi} from '../../api/adminReport.api';
import {actionsForReport, type AdminReport, type ReportStatus, type ResolveAction} from '../../api/adminReport.models';
import {useAuth} from '../../auth/AuthContext';
import {LoadingRows} from '../../components/LoadingRows';
import {EmptyState, Field, Notice, Screen, shared, TextButton} from '../../components/ui';
import {usePagedList} from '../../hooks/usePagedList';
import {useSubmission} from '../../hooks/useSubmission';
import type {AdminStackParams} from '../../navigation/types';
import {colors, type} from '../../theme';
import {timeAgo} from '../../utils/postFormat';

type Filter = ReportStatus | 'all';
const filters: Array<{key:Filter; label:string}> = [{key:'pending',label:'Chờ xử lý'},{key:'resolved',label:'Đã xử lý'},{key:'dismissed',label:'Đã bỏ qua'},{key:'all',label:'Tất cả'}];
const statusLabels: Record<ReportStatus,string> = {pending:'Chờ xử lý',resolved:'Đã xử lý',dismissed:'Đã bỏ qua'};
const labels: Record<ResolveAction,string> = {dismiss:'Bỏ qua báo cáo',hide_post:'Ẩn bài viết',delete_post:'Xóa bài viết',hide_comment:'Ẩn bình luận',delete_comment:'Xóa bình luận'};

export function AdminReportsScreen({navigation}: NativeStackScreenProps<AdminStackParams,'AdminReports'>) {
  const {state} = useAuth();
  const isAdmin = state.user?.role === 'admin';
  const [filter,setFilter] = useState<Filter>('pending');
  const filterRef = useRef(filter);
  filterRef.current = filter;
  const [selectedId,setSelectedId] = useState<string | null>(null);
  const [note,setNote] = useState('');
  const listLoader = useCallback((page:number,limit:number,query:string,signal:AbortSignal) =>
    isAdmin ? adminReportApi.list(page,limit,query,signal) : Promise.resolve({items:[],hasNext:false}),[isAdmin]);
  const list = usePagedList(listLoader,filter);
  const mutation = useSubmission();
  const select = (report:AdminReport) => {
    const id = String(report.id);
    setSelectedId(current => current === id ? null : id);
    setNote(report.adminNote ?? '');
  };
  const resolve = (report:AdminReport,action:ResolveAction) => {
    const run = () => mutation.submit(async () => {
      await adminReportApi.resolve(report.id,{action,...(note.trim()?{admin_note:note.trim()}:{})});
      setSelectedId(null);
      if (filterRef.current === filter) await list.reload();
    });
    if (action === 'dismiss') {run(); return;}
    Alert.alert(labels[action],`Xác nhận ${labels[action].toLowerCase()} cho báo cáo #${report.id}?`,[
      {text:'Hủy',style:'cancel'},
      {text:'Xác nhận',style:action.startsWith('delete')?'destructive':'default',onPress:run},
    ]);
  };

  if (!isAdmin) return <Screen title="Quản lý báo cáo" back={navigation.goBack} bottom><EmptyState icon="slash" title="Không có quyền truy cập" /></Screen>;
  return <Screen title="Quản lý báo cáo" back={navigation.goBack} bottom>
    <FlatList data={list.items} style={shared.contentWidth} contentContainerStyle={shared.list}
      keyExtractor={item=>String(item.id)} refreshing={list.mode==='refreshing'} onRefresh={list.reload}
      onEndReached={list.loadMore} onEndReachedThreshold={0.4}
      ListHeaderComponent={<View style={styles.header}>
        <Text accessibilityRole="header" style={type.heading}>Báo cáo</Text>
        <View style={styles.filters}>{filters.map(option=><TextButton key={option.key} label={option.label} disabled={filter===option.key} onPress={()=>{setFilter(option.key);setSelectedId(null);}} />)}</View>
        {list.error && <><Notice message={list.error}/><TextButton label="Thử lại báo cáo" onPress={list.retry}/></>}
        {mutation.error && <Notice message={mutation.error}/>}
      </View>}
      ListEmptyComponent={list.mode==='loading'?<LoadingRows/>:list.error?undefined:<EmptyState icon="flag" title="Không có báo cáo"/>}
      ListFooterComponent={list.mode==='more'?<ActivityIndicator color={colors.accent}/>:list.failedMode==='more'?<TextButton label="Thử tải thêm báo cáo" onPress={list.retryMore}/>:undefined}
      renderItem={({item})=>{const selected=selectedId===String(item.id);return <View style={[shared.card,styles.card]}>
        <Text style={type.title}>{item.targetType==='post'?'Bài viết':'Bình luận'} #{item.targetId}</Text>
        <Text style={type.muted}>Lý do: {item.reason}</Text>
        <Text style={type.small}>{statusLabels[item.status] ?? item.status} · {timeAgo(item.createdAt)}</Text>
        {item.reporterName && <Text style={type.small}>Người báo cáo: {item.reporterName}</Text>}
        <TextButton label={selected?'Thu gọn':'Xem chi tiết báo cáo'} onPress={()=>select(item)}/>
        {selected && <View style={styles.detail}>
          {item.targetContent && <Text style={type.body}>Nội dung: {item.targetContent}</Text>}
          {item.targetAuthorName && <Text style={type.small}>Tác giả: {item.targetAuthorName}</Text>}
          {item.reporterId !== null && <Text style={type.small}>ID người báo cáo: {item.reporterId}</Text>}
          {item.resolvedAt && <Text style={type.small}>Xử lý lúc: {item.resolvedAt}</Text>}
          {item.status==='pending' ? <>
            <Field label="Ghi chú quản trị (tùy chọn)" value={note} onChangeText={setNote} multiline maxLength={500} editable={!mutation.busy}/>
            {actionsForReport(item.targetType).map(action=><TextButton key={action} label={labels[action]} disabled={mutation.busy} onPress={()=>resolve(item,action)}/>) }
          </> : item.adminNote ? <Text style={type.small}>Ghi chú: {item.adminNote}</Text> : null}
        </View>}
      </View>;}}
    />
  </Screen>;
}
const styles=StyleSheet.create({header:{gap:10,paddingVertical:8},filters:{flexDirection:'row',flexWrap:'wrap',gap:4},card:{gap:6},detail:{gap:8,borderTopWidth:1,borderTopColor:colors.line,paddingTop:8}});
