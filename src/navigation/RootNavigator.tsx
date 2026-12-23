import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
} from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { LogoMark } from '../components/LogoMark';
import { useUnreadNotifications } from '../hooks/useUnreadNotifications';
import {
  Brand,
  Button,
  EmptyState,
  Screen,
  TextButton,
  type IconName,
} from '../components/ui';
import {
  SignInPrompt,
  type SignInPromptCopy,
} from '../components/SignInPrompt';
import { useReducedMotion } from '../design/useReducedMotion';
import { tabScreenOptions } from './tabOptions';
import { ComposeTabIcon } from './TabIcon';
import { HideableTabBar } from './HideableTabBar';
import { TabBarVisibilityProvider } from './tabBarVisibility';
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
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { hasSeenWelcome, markWelcomeSeen } from '../storage/firstRun';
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

/** Floating reader tab bar that the Home feed can slide away. */
const renderTabBar = (props: BottomTabBarProps) => (
  <HideableTabBar {...props} />
);

/** The compose tab shows only its tile; VoiceOver still reads "Viết bài". */
const hiddenLabel = () => null;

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

/** A tab that needs an account: guests see a sign-in prompt instead. */
function signedInOnly(Component: ComponentType, prompt: SignInPromptCopy) {
  return function SignedInOnly() {
    const { state } = useAuth();
    return state.status === 'signedIn' ? (
      <Component />
    ) : (
      <SignInPrompt {...prompt} />
    );
  };
}

const CreateTab = signedInOnly(CreatePostScreen, {
  title: 'Viết bài',
  icon: 'edit-3',
  heading: 'Đăng nhập để viết bài',
  detail:
    'Bài viết được lưu vào tài khoản của bạn và gửi cho quản trị viên duyệt.',
});
const ProfileTab = signedInOnly(UserProfileScreen, {
  title: 'Cá nhân',
  icon: 'user',
  heading: 'Bạn đang xem với tư cách khách',
  detail:
    'Đăng nhập để thích bài viết, bình luận, viết bài và theo dõi bài của bạn.',
});
const NOTIFICATIONS_PROMPT: SignInPromptCopy = {
  title: 'Thông báo',
  icon: 'bell',
  heading: 'Đăng nhập để nhận thông báo',
  detail: 'Biết ngay khi bài của bạn được duyệt hoặc có người bình luận.',
};

function MainTabs() {
  const { state } = useAuth();
  const signedIn = state.status === 'signedIn';
  const { unread, refreshAfterRead } = useUnreadNotifications(signedIn);
  const badge = unread > 99 ? '99+' : unread || undefined;
  const reduced = useReducedMotion();
  const screenOptions = useMemo(
    () => tabScreenOptions<MainTabParams>(tabIcons, reduced),
    [reduced],
  );

  return (
    <TabBarVisibilityProvider>
      <Tab.Navigator screenOptions={screenOptions} tabBar={renderTabBar}>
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
          component={CreateTab}
          options={{
            title: 'Viết bài',
            tabBarLabel: hiddenLabel,
            tabBarAccessibilityLabel: 'Viết bài',
            tabBarIcon: ({ focused }) => <ComposeTabIcon focused={focused} />,
          }}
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
          {() =>
            signedIn ? (
              <NotificationsScreen unread={unread} onRead={refreshAfterRead} />
            ) : (
              <SignInPrompt {...NOTIFICATIONS_PROMPT} />
            )
          }
        </Tab.Screen>
        <Tab.Screen
          name="Profile"
          component={ProfileTab}
          options={{ title: 'Cá nhân' }}
        />
      </Tab.Navigator>
    </TabBarVisibilityProvider>
  );
}

/**
 * Whether this device has seen the first-run welcome. `null` while the flag is
 * being read. Signing in also counts as seen, so a later sign-out opens the
 * app directly instead of the intro.
 */
function useWelcomeSeen(signedIn: boolean) {
  const [seen, setSeen] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    hasSeenWelcome().then(value => {
      if (alive) {
        setSeen(value);
      }
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (signedIn && seen === false) {
      markWelcomeSeen();
      setSeen(true);
    }
  }, [signedIn, seen]);
  const finish = useCallback(() => {
    markWelcomeSeen();
    setSeen(true);
  }, []);
  return { seen, finish };
}

export function RootNavigator() {
  const { state, retry, signOut } = useAuth();
  const welcome = useWelcomeSeen(state.status === 'signedIn');
  const checking =
    state.status === 'loading' ||
    (welcome.seen === null && state.status !== 'offline');
  if (checking || state.status === 'offline') {
    return (
      <Screen bottom>
        <View style={styles.session}>
          {state.status !== 'offline' ? (
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel="Đang kiểm tra phiên đăng nhập"
            >
              <LogoMark size={88} blink />
            </View>
          ) : (
            <>
              <Brand />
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
        ) : (
          // Readers and guests share the tabs and every reading screen.
          // Screens that change account data exist only when signed in; a
          // guest gets the sign-in sheet instead, which closes after sign-in.
          <>
            {state.status === 'signedOut' && welcome.seen === false ? (
              // First launch only: intro steps, then the start screen.
              <Root.Screen name="Welcome">
                {() => <WelcomeScreen onDone={welcome.finish} />}
              </Root.Screen>
            ) : null}
            <Root.Screen name="Main" component={MainTabs} />
            {/* [TV2] */}
            <Root.Screen name="PostDetail" component={PostDetailScreen} />
            <Root.Screen name="CategoryPosts" component={CategoryPostsScreen} />
            <Root.Screen name="Search" component={SearchScreen} />
            <Root.Screen name="AuthorProfile" component={AuthorProfileScreen} />
            {state.status === 'signedIn' ? (
              <>
                <Root.Screen name="EditProfile" component={EditProfileScreen} />
                <Root.Screen name="EditPost" component={EditPostScreen} />
                <Root.Screen name="MyPosts" component={MyPostsScreen} />
                <Root.Screen name="LikedPosts" component={LikedPostsScreen} />
                <Root.Screen
                  name="ChangePassword"
                  component={ChangePasswordScreen}
                />
              </>
            ) : (
              <Root.Screen
                name="Auth"
                component={AuthNavigator}
                options={{ presentation: 'modal' }}
              />
            )}
          </>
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
