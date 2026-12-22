import React from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import {
  DefaultTheme,
  NavigationContainer,
  type RouteProp,
} from '@react-navigation/native';
import {
  createBottomTabNavigator,
  type BottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { useUnreadNotifications } from '../hooks/useUnreadNotifications';
import {
  Brand,
  Button,
  EmptyState,
  Icon,
  Screen,
  TextButton,
  type IconName,
} from '../components/ui';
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
import { ReportResultScreen } from '../screens/ReportResultScreen';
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
};
const tabIcons: Record<keyof MainTabParams, IconName> = {
  Home: 'home',
  Categories: 'grid',
  Create: 'plus',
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

function tabScreenOptions({
  route,
}: {
  route: RouteProp<MainTabParams>;
}): BottomTabNavigationOptions {
  return {
    headerShown: false,
    tabBarActiveTintColor: colors.accentDark,
    tabBarInactiveTintColor: colors.muted,
    tabBarHideOnKeyboard: true,
    tabBarStyle: styles.tabBar,
    tabBarLabelStyle: styles.tabLabel,
    tabBarIcon: ({ color, focused }) => (
      <View
        style={[
          styles.tabIcon,
          focused && styles.tabIconActive,
          route.name === 'Create' && styles.createIcon,
        ]}
      >
        <Icon
          name={tabIcons[route.name]}
          size={route.name === 'Create' ? 22 : 19}
          color={route.name === 'Create' ? colors.surface : color}
        />
      </View>
    ),
  };
}

function MainTabs() {
  const { unread, refreshAfterRead } = useUnreadNotifications();
  const badge = unread > 99 ? '99+' : unread || undefined;

  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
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
                action={<Button label="Thử lại" onPress={retry} />}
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
        {state.status === 'signedIn' ? (
          <>
            <Root.Screen name="Main" component={MainTabs} />
            <Root.Screen name="EditProfile" component={EditProfileScreen} />
            <Root.Screen name="AuthorProfile" component={AuthorProfileScreen} />
            <Root.Screen name="EditPost" component={EditPostScreen} />
            <Root.Screen name="MyPosts" component={MyPostsScreen} />
            <Root.Screen name="LikedPosts" component={LikedPostsScreen} />
            <Root.Screen name="ReportResult" component={ReportResultScreen} />
            <Root.Screen
              name="ChangePassword"
              component={ChangePasswordScreen}
            />
            {/* [TV2] */}
            <Root.Screen name="PostDetail" component={PostDetailScreen} />
            <Root.Screen name="CategoryPosts" component={CategoryPostsScreen} />
            <Root.Screen name="Search" component={SearchScreen} />
            {state.user.role === 'admin' && (
              <Root.Screen name="Admin" component={AdminNavigator} />
            )}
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
  tabBar: {
    borderTopColor: colors.line,
    backgroundColor: colors.surface,
    boxShadow: '0px -5px 24px rgba(39, 25, 60, 0.06)',
  },
  tabLabel: { fontSize: 10, fontWeight: '700', paddingTop: 3 },
  notificationBadge: { backgroundColor: colors.danger, color: colors.surface },
  tabIcon: {
    width: 42,
    height: 29,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconActive: { backgroundColor: colors.lavender },
  createIcon: { width: 43, height: 30, backgroundColor: colors.accent },
});
