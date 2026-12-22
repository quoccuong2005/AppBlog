import React, { useMemo } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../auth/AuthContext';
import type { IconName } from '../design/Icon';
import { useReducedMotion } from '../design/useReducedMotion';
import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { AdminModerationScreen } from '../screens/admin/AdminModerationScreen';
import { AdminUsersScreen } from '../screens/admin/AdminUsersScreen';
import { UserProfileScreen } from '../screens/profile/ProfileScreens';
import { tabScreenOptions } from './tabOptions';
import type { AdminTabParams } from './types';

const Tab = createBottomTabNavigator<AdminTabParams>();

const icons: Record<keyof AdminTabParams, IconName> = {
  AdminModeration: 'check-square',
  AdminDashboard: 'pie-chart',
  AdminUsers: 'users',
  AdminProfile: 'user',
};

/**
 * Admin accounts: four tabs instead of the user tabs. Kiểm duyệt comes
 * first because reviewing what is waiting is the admin's main job.
 */
export function AdminNavigator() {
  const { state } = useAuth();
  const reduced = useReducedMotion();
  const screenOptions = useMemo(
    () => tabScreenOptions<AdminTabParams>(icons, reduced),
    [reduced],
  );
  if (state.user?.role !== 'admin') {
    return null;
  }
  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen
        name="AdminModeration"
        component={AdminModerationScreen}
        options={{ title: 'Kiểm duyệt' }}
      />
      <Tab.Screen
        name="AdminDashboard"
        component={AdminDashboardScreen}
        options={{ title: 'Tổng quan' }}
      />
      <Tab.Screen
        name="AdminUsers"
        component={AdminUsersScreen}
        options={{ title: 'Người dùng' }}
      />
      <Tab.Screen
        name="AdminProfile"
        component={UserProfileScreen}
        options={{ title: 'Cá nhân' }}
      />
    </Tab.Navigator>
  );
}
