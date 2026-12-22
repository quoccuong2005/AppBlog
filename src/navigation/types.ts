import type { NavigatorScreenParams } from '@react-navigation/native';
import type { Post } from '../api/content.models';

export type AuthStackParams = {
  Login: { email?: string; message?: string } | undefined;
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

export type AdminStackParams = {
  AdminDashboard: undefined;
  AdminUsers: undefined;
  AdminPostApproval: undefined;
  AdminReports: undefined;
  AdminComments: undefined;
};

export type RootStackParams = {
  Auth: NavigatorScreenParams<AuthStackParams> | undefined;
  Main: NavigatorScreenParams<MainTabParams> | undefined;
  EditProfile: undefined;
  AuthorProfile: { userId: number };
  EditPost: { post: Post };
  MyPosts: undefined;
  LikedPosts: undefined;
  ChangePassword: undefined;
  Admin: NavigatorScreenParams<AdminStackParams> | undefined;
} & import('./feedTypes').FeedRootParams;
