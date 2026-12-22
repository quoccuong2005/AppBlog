import React, { useMemo } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { useUnreadNotifications } from '../hooks/useUnreadNotifications';
import {
  Brand,
  Button,
  EmptyState,
  Screen,
  TextButton,
  type IconName,
} from '../components/ui';
import { useReducedMotion } from '../design/useReducedMotion';
import { tabScreenOptions } from './tabOptions';
import {
  ForgotPasswordScreen,
  LoginScreen,
  RegisterScreen,
  ResetPasswordScreen,
  VerifyOTPScreen,
} from '../screens/auth/AuthScreens';
import { CreatePostScreen } from '../screens/CreatePostScreen';
import { EditPostScreen } from '../screens/EditPostScreen';
import { MyPostsScreen } from '../screens/MyPostsScreen';
import { LikedPostsScreen } from '../screens/LikedPostsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { AuthorProfileScreen } from '../screens/profile/AuthorProfileScreen';
import {
  ChangePasswordScreen,
  EditProfileScreen,
  UserProfileScreen,
} from '../screens/profile/ProfileScreens';
import { colors } from '../theme';
import { AdminNavigator } from './AdminNavigator';
// [TV2]
import { BrowseCategoriesScreen } from '../screens/posts/BrowseCategoriesScreen';
import { CategoryPostsScreen } from '../screens/posts/CategoryPostsScreen';
import { HomeFeedScreen } from '../screens/posts/HomeFeedScreen';
import { PostDetailScreen } from '../screens/posts/PostDetailScreen';
import { SearchScreen } from '../screens/posts/SearchScreen';
import type { AuthStackParams, MainTabParams, RootStackParams } from './types';

const Root = createNativeStackNavigator<RootStackParams>();
const Auth = createNativeStackNavigator<AuthStackParams>();
const Tab = createBottomTabNavigator<MainTabParams>();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.accent,
    background: colors.background,
    card: colors.surface,
    text: colors.ink,
    border: colors.line,
  },
};
const stackOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: colors.background },
  // iOS push with swipe-back from anywhere on the screen, not just the edge.
  animation: 'default' as const,
  gestureEnabled: true,
  fullScreenGestureEnabled: true,
  statusBarStyle: 'dark' as const,
};
const tabIcons: Record<keyof MainTabParams, IconName> = {
  Home: 'home',
  Categories: 'grid',
  Create: 'plus-square',
  Notifications: 'bell',
  Profile: 'user',
};

function AuthNavigator() {
  return (
    <Auth.Navigator screenOptions={stackOptions}>
      <Auth.Screen name="Login" component={LoginScreen} />
      <Auth.Screen name="Register" component={RegisterScreen} />
      <Auth.Screen name="VerifyOTP" component={VerifyOTPScreen} />
      <Auth.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Auth.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </Auth.Navigator>
  );
}

function MainTabs() {
  const { unread, refreshAfterRead } = useUnreadNotifications();
  const badge = unread > 99 ? '99+' : unread || undefined;
  const reduced = useReducedMotion();
  const screenOptions = useMemo(
    () => tabScreenOptions<MainTabParams>(tabIcons, reduced),
    [reduced],
  );

  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen
        name="Home"
        component={HomeFeedScreen}
        options={{ title: 'Trang chủ' }}
      />
      <Tab.Screen
        name="Categories"
        component={BrowseCategoriesScreen}
        options={{ title: 'Chuyên mục' }}
      />
      <Tab.Screen
        name="Create"
        component={CreatePostScreen}
        options={{ title: 'Viết bài' }}
      />
      <Tab.Screen
        name="Notifications"
        options={{
          title: 'Thông báo',
          tabBarBadge: badge,
          tabBarBadgeStyle: styles.notificationBadge,
          tabBarAccessibilityLabel: unread
            ? `Thông báo, ${unread} chưa đọc`
            : undefined,
        }}
      >
        {() => (
          <NotificationsScreen unread={unread} onRead={refreshAfterRead} />
        )}
      </Tab.Screen>
      <Tab.Screen
        name="Profile"
        component={UserProfileScreen}
        options={{ title: 'Cá nhân' }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { state, retry, signOut } = useAuth();
  if (state.status === 'loading' || state.status === 'offline') {
    return (
      <Screen bottom>
        <View style={styles.session}>
          <Brand />
          {state.status === 'loading' ? (
            <ActivityIndicator
              accessibilityLabel="Đang kiểm tra phiên đăng nhập"
              color={colors.accent}
            />
          ) : (
            <>
              <EmptyState
                title="Không thể kiểm tra phiên đăng nhập"
                icon="wifi-off"
                detail={state.message}
                action={
                  <Button label="Thử lại" icon="refresh-cw" onPress={retry} />
                }
              />
              <TextButton
                label="Đăng nhập lại"
                onPress={() => {
                  signOut().catch(() =>
                    Alert.alert('Không thể xóa phiên lưu trên thiết bị.'),
                  );
                }}
              />
            </>
          )}
        </View>
      </Screen>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Root.Navigator screenOptions={stackOptions}>
        {state.status === 'signedIn' && state.user.role === 'admin' ? (
          // Admin accounts only get the admin area (its own tab bar), plus the
          // screens it opens: post review, profile and password.
          <>
            <Root.Screen name="Admin" component={AdminNavigator} />
            <Root.Screen name="EditProfile" component={EditProfileScreen} />
            <Root.Screen name="PostDetail" component={PostDetailScreen} />
            <Root.Screen name="AuthorProfile" component={AuthorProfileScreen} />
            <Root.Screen name="CategoryPosts" component={CategoryPostsScreen} />
            <Root.Screen name="ReaderHome" component={HomeFeedScreen} />
            <Root.Screen name="Search" component={SearchScreen} />
            <Root.Screen
              name="ChangePassword"
              component={ChangePasswordScreen}
            />
          </>
        ) : state.status === 'signedIn' ? (
          <>
            <Root.Screen name="Main" component={MainTabs} />
            <Root.Screen name="EditProfile" component={EditProfileScreen} />
            <Root.Screen name="AuthorProfile" component={AuthorProfileScreen} />
            <Root.Screen name="EditPost" component={EditPostScreen} />
            <Root.Screen name="MyPosts" component={MyPostsScreen} />
            <Root.Screen name="LikedPosts" component={LikedPostsScreen} />
            <Root.Screen
              name="ChangePassword"
              component={ChangePasswordScreen}
            />
            {/* [TV2] */}
            <Root.Screen name="PostDetail" component={PostDetailScreen} />
            <Root.Screen name="CategoryPosts" component={CategoryPostsScreen} />
            <Root.Screen name="Search" component={SearchScreen} />
          </>
        ) : (
          <Root.Screen name="Auth" component={AuthNavigator} />
        )}
      </Root.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  session: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 17,
    paddingHorizontal: 24,
  },
  notificationBadge: {
    backgroundColor: colors.danger,
    color: colors.surface,
    fontSize: 11,
    fontWeight: '700',
  },
});
