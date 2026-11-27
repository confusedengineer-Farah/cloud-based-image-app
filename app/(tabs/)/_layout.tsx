// Main Tabs Layout - Bottom tab navigation

import React from 'react';
import { Tabs } from 'expo-router';
import { useThemeValue, semanticColors } from '@/theme';
import { TabIcons } from '@/components/common/TabIcons';

export default function TabsLayout() {
  const theme = useThemeValue();
  const colors = semanticColors;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary(theme),
        tabBarInactiveTintColor: colors.textTertiary(theme),
        tabBarStyle: {
          backgroundColor: colors.tabBarBackground(theme),
          borderTopWidth: 0.5,
          borderTopColor: colors.tabBarBorder(theme),
          height: 84,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          letterSpacing: 0.5,
          textTransform: 'uppercase',
          marginTop: 4,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Memories',
          tabBarIcon: ({ focused, color }) => (
            <TabIcons.Photos focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="albums"
        options={{
          title: 'Albums',
          tabBarIcon: ({ focused, color }) => (
            <TabIcons.Albums focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="upload"
        options={{
          title: 'Upload',
          tabBarIcon: ({ focused, color }) => (
            <TabIcons.Upload focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ focused, color }) => (
            <TabIcons.Settings focused={focused} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}