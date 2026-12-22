// Shared bottom tab bar look (direction A), used by the user tabs and the admin tabs.
import React from 'react';
import { StyleSheet } from 'react-native';
import type { ParamListBase, RouteProp } from '@react-navigation/native';
import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';
import type { IconName } from '../design/Icon';
import { colors } from '../theme';
import { TabIcon } from './TabIcon';

export function tabScreenOptions<P extends ParamListBase>(
  icons: Record<keyof P, IconName>,
  reduced: boolean,
): (props: { route: RouteProp<P> }) => BottomTabNavigationOptions {
  return ({ route }) => ({
    headerShown: false,
    // Cross-fade between tabs; no animation with Reduce Motion.
    animation: reduced ? 'none' : 'fade',
    tabBarActiveTintColor: colors.accent,
    tabBarInactiveTintColor: colors.muted,
    tabBarHideOnKeyboard: true,
    tabBarStyle: tabStyles.tabBar,
    tabBarLabelStyle: tabStyles.tabLabel,
    tabBarItemStyle: tabStyles.tabItem,
    tabBarIcon: ({ color, focused }) => (
      <TabIcon
        name={icons[route.name as keyof P]}
        focused={focused}
        color={color}
      />
    ),
  });
}

export const tabStyles = StyleSheet.create({
  tabBar: {
    borderTopColor: '#D1D1D6',
    borderTopWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(249, 249, 251, 0.97)',
    paddingTop: 4,
  },
  tabItem: { gap: 1 },
  tabLabel: { fontSize: 10, lineHeight: 13, fontWeight: '500' },
});
