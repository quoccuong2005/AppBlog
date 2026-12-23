import type { NavigatorScreenParams } from '@react-navigation/native';
import type { Post } from '../api/content.models';

export type AuthStackParams = {
  Login:
    | {
        email?: string;
        message?: string;
        /** Why a guest is asked to sign in ("Đăng nhập để thích bài viết."). */
        reason?: string;
      }
    | undefined;
  Register: undefined;
  VerifyOTP: { email: string };
  ForgotPassword: undefined;
  ResetPassword: undefined;
};

export type MainTabParams = {
  Home: undefined;
  Categories: undefined;
  Create: undefined;
  Notifications: undefined;
  Profile: undefined;
};

/** Sections of the admin "Kiểm duyệt" tab. */
export type ModerationSection = 'posts' | 'reports' | 'comments';

/** Admin accounts get these tabs instead of `MainTabParams`. */
export type AdminTabParams = {
  AdminModeration: { section?: ModerationSection } | undefined;
  AdminDashboard: undefined;
  AdminUsers: undefined;
  AdminProfile: undefined;
};

export type RootStackParams = {
  /** First launch while signed out: intro steps and the start screen. */
  Welcome: undefined;
  Auth: NavigatorScreenParams<AuthStackParams> | undefined;
  Main: NavigatorScreenParams<MainTabParams> | undefined;
  EditProfile: undefined;
  AuthorProfile: { userId: number };
  EditPost: { post: Post };
  MyPosts: undefined;
  LikedPosts: undefined;
  ChangePassword: undefined;
  Admin: NavigatorScreenParams<AdminTabParams> | undefined;
  /** Admin only: the public home feed, opened from the admin Cá nhân tab. */
  ReaderHome: undefined;
} & import('./feedTypes').FeedRootParams;
