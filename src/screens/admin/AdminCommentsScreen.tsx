import React, {useCallback, useState} from 'react';
import {ActivityIndicator, Alert, FlatList, StyleSheet, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {adminCommentApi} from '../../api/adminComment.api';
import type {AdminComment} from '../../api/adminComment.models';
import {useAuth} from '../../auth/AuthContext';
import {LoadingRows} from '../../components/LoadingRows';
import {EmptyState, Field, Notice, Screen, shared, TextButton} from '../../components/ui';
import {usePagedList} from '../../hooks/usePagedList';
import {useSubmission} from '../../hooks/useSubmission';
import type {AdminStackParams} from '../../navigation/types';
import {colors, type} from '../../theme';
import {timeAgo} from '../../utils/postFormat';

export function AdminCommentsScreen({navigation}:NativeStackScreenProps<AdminStackParams,'AdminComments'>) {
  const {state}=useAuth();
  const isAdmin=state.user?.role==='admin';
  const [postInput,setPostInput]=useState('');
  const [postFilter,setPostFilter]=useState('');
  const listLoader=useCallback((page:number,limit:number,query:string,signal:AbortSignal)=>
    isAdmin?adminCommentApi.list(page,limit,query,signal):Promise.resolve({items:[],hasNext:false}),[isAdmin]);
  const list=usePagedList(listLoader,postFilter);
  const mutation=useSubmission();
  const validFilter=!postInput.trim() || /^[1-9]\d*$/.test(postInput.trim());
  const applyFilter=()=>{if(validFilter)setPostFilter(postInput.trim());};
  const remove=(item:AdminComment)=>Alert.alert('Xóa bình luận?',`Bình luận #${item.id} sẽ bị xóa.`,[
    {text:'Hủy',style:'cancel'},
    {text:'Xóa',style:'destructive',onPress:()=>mutation.submit(async()=>{await adminCommentApi.remove(item.id);await list.reload();})},
  ]);
  if (!isAdmin) return <Screen title="Quản lý bình luận" back={navigation.goBack} bottom><EmptyState icon="slash" title="Không có quyền truy cập" /></Screen>;
  return <Screen title="Quản lý bình luận" back={navigation.goBack} bottom>
    <FlatList data={list.items} style={shared.contentWidth} contentContainerStyle={shared.list} keyExtractor={item=>String(item.id)}
      refreshing={list.mode==='refreshing'} onRefresh={list.reload} onEndReached={list.loadMore} onEndReachedThreshold={0.4}
      ListHeaderComponent={<View style={styles.header}>
        <Text accessibilityRole="header" style={type.heading}>Bình luận quản trị</Text>
        <Field label="Lọc theo ID bài viết" keyboardType="number-pad" value={postInput} onChangeText={setPostInput} placeholder="Để trống để xem tất cả" />
        {!validFilter && <Notice message="ID bài viết phải là số dương."/>}
        <TextButton label="Áp dụng bộ lọc" disabled={!validFilter} onPress={applyFilter}/>
        {list.error && <><Notice message={list.error}/><TextButton label="Thử lại bình luận quản trị" onPress={list.retry}/></>}
        {mutation.error && <Notice message={mutation.error}/>}
      </View>}
      ListEmptyComponent={list.mode==='loading'?<LoadingRows/>:list.error?undefined:<EmptyState icon="message-circle" title="Không có bình luận"/>}
      ListFooterComponent={list.mode==='more'?<ActivityIndicator color={colors.accent}/>:list.failedMode==='more'?<TextButton label="Thử tải thêm bình luận" onPress={list.retryMore}/>:undefined}
      renderItem={({item})=><View style={[shared.card,styles.card]}>
        <Text style={type.title}>{item.authorName ?? 'Không có tên tác giả'}</Text>
        <Text style={type.body}>{item.content}</Text>
        {item.postId !== null && <Text style={type.small}>Bài viết #{item.postId}{item.postTitle?` · ${item.postTitle}`:''}</Text>}
        {item.parentId !== null && <Text style={type.small}>Trả lời bình luận #{item.parentId}</Text>}
        <Text style={type.small}>{item.hidden===null?'':item.hidden?'Đã ẩn · ':'Đang hiện · '}{timeAgo(item.createdAt)}</Text>
        <TextButton label={`Xóa bình luận #${item.id}`} disabled={mutation.busy} onPress={()=>remove(item)}/>
      </View>}
    />
  </Screen>;
}
const styles=StyleSheet.create({header:{gap:10,paddingVertical:8},card:{gap:8}});
