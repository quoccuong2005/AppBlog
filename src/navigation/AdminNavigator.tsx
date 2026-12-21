import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { AdminUsersScreen } from '../screens/admin/AdminUsersScreen';
import { AdminPostApprovalScreen } from '../screens/admin/AdminPostApprovalScreen';
import { AdminReportsScreen } from '../screens/admin/AdminReportsScreen';
import { AdminCommentsScreen } from '../screens/admin/AdminCommentsScreen';
import { colors } from '../theme';
import type { AdminStackParams } from './types';

const Stack = createNativeStackNavigator<AdminStackParams>();

export function AdminNavigator() {
  const { state } = useAuth();
  if (state.user?.role !== 'admin') {
    return null;
  }
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
      <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
      <Stack.Screen
        name="AdminPostApproval"
        component={AdminPostApprovalScreen}
      />
      <Stack.Screen name="AdminReports" component={AdminReportsScreen} />
      <Stack.Screen name="AdminComments" component={AdminCommentsScreen} />
    </Stack.Navigator>
  );
}
