import React,{useCallback,useRef} from 'react';
import {ActivityIndicator,FlatList,Text,View} from 'react-native';
import {useFocusEffect,useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {likedPostApi} from '../api/likedPost.api';
import type {FeedPost} from '../api/feed.models';
import {PostCard} from '../components/feed/PostCard';
import {EmptyState,Notice,Screen,shared,TextButton} from '../components/ui';
import {usePagedList} from '../hooks/usePagedList';
import type {RootStackParams} from '../navigation/types';
import {colors,type} from '../theme';

const LIKED_PAGE_SIZE=10;

export function LikedPostsScreen(){
 const navigation=useNavigation<NativeStackNavigationProp<RootStackParams>>();
 const load=useCallback((page:number,limit:number,_query:string,signal:AbortSignal)=>likedPostApi.list(page,limit,signal),[]);
 // Backend default for liked-posts is 10 (d20f099); request it explicitly.
 const list=usePagedList(load,'',LIKED_PAGE_SIZE);
 const reloadRef=useRef(list.reload);reloadRef.current=list.reload;
 const seen=useRef(false);
 useFocusEffect(useCallback(()=>{if(seen.current)reloadRef.current();else seen.current=true;},[]));
 return <Screen title="Bài viết đã thích" back={navigation.goBack} bottom>
  <FlatList data={list.items} keyExtractor={item=>String(item.id)} style={shared.contentWidth} contentContainerStyle={shared.list}
   refreshing={list.mode==='refreshing'} onRefresh={list.reload} onEndReached={list.loadMore} onEndReachedThreshold={0.4}
   ListHeaderComponent={<View><Text accessibilityRole="header" style={type.heading}>Bài viết đã thích</Text>{list.error&&<><Notice message={list.error}/><TextButton label="Thử lại" onPress={list.retry}/></>}</View>}
   ListEmptyComponent={list.mode==='loading'?<ActivityIndicator color={colors.accent}/>:list.error?undefined:<EmptyState icon="heart" title="Chưa có bài viết đã thích"/>}
   ListFooterComponent={list.mode==='more'?<ActivityIndicator color={colors.accent}/>:list.failedMode==='more'?<TextButton label="Thử tải thêm" onPress={list.retryMore}/>:undefined}
   renderItem={({item}:{item:FeedPost})=><PostCard post={item} onPress={post=>navigation.navigate('PostDetail',{slug:post.slug})}/>}/>
 </Screen>;
}
