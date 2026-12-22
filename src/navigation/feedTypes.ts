// [TV2] Route của phân hệ Feed / Chi tiết bài / Kiểm duyệt.
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { CategoryRef, FeedPost } from '../api/feed.models';
import type { AdminStackParams, MainTabParams, RootStackParams } from './types';

export type FeedRootParams = {
  /** fallbackPost: dữ liệu từ màn kiểm duyệt khi bài chưa công khai (API công khai trả 404). */
  PostDetail:
    | { slug: string; fallbackPost?: FeedPost; postId?: never; focusCommentId?: number }
    | { postId: number; slug?: never; fallbackPost?: never; focusCommentId?: never };
  CategoryPosts: { category: CategoryRef };
  Search: undefined;
};

export type FeedTabProps<T extends keyof MainTabParams> = CompositeScreenProps<
  BottomTabScreenProps<MainTabParams, T>,
  NativeStackScreenProps<RootStackParams>
>;

export type FeedRootProps<T extends keyof FeedRootParams> =
  NativeStackScreenProps<RootStackParams, T>;

export type AdminFeedProps<T extends keyof AdminStackParams> =
  CompositeScreenProps<
    NativeStackScreenProps<AdminStackParams, T>,
    NativeStackScreenProps<RootStackParams>
  >;
