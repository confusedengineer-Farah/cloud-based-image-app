// Main Tabs Layout - Bottom tab navigation

import React from 'react';
import { Tabs } from 'expo-router';
import { useThemeValue, semanticColors } from '../../src/theme';
import { Colors } from '../../src/constants/colors';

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
            <TabIcon name="photos" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="albums"
        options={{
          title: 'Albums',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name="albums" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="upload"
        options={{
          title: 'Upload',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name="upload" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon name="settings" focused={focused} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

// Simple tab icons using React Native Views
const TabIcon: React.FC<{ name: string; focused: boolean; color: string }> = ({
  name,
  focused,
  color,
}) => {
  const size = focused ? 26 : 24;
  const strokeWidth = focused ? 2.5 : 2;

  const renderIcon = () => {
    switch (name) {
      case 'photos':
        return (
          <>
            <Rect x={3} y={3} width={18} height={14} rx={2} />
            <Rect x={7} y={7} width={3} height={3} rx={1.5} fill={focused ? color : 'transparent'} />
            <Rect x={14} y={5} width={3} height={3} rx={1.5} fill={focused ? color : 'transparent'} />
          </>
        );
      case 'albums':
        return (
          <>
            <Rect x={4} y={5} width={10} height={10} rx={2} />
            <Rect x={10} y={9} width={10} height={10} rx={2} />
            <Rect x={4} y={13} width={3} height={3} rx={1.5} fill={focused ? color : 'transparent'} />
            <Rect x={10} y={17} width={3} height={3} rx={1.5} fill={focused ? color : 'transparent'} />
          </>
        );
      case 'upload':
        return (
          <>
            <Path d="M12,4 L12,20 M7,15 L12,20 L17,15" />
            <Rect x={4} y={22} width={16} height={2} rx={1} />
          </>
        );
      case 'settings':
        return (
          <>
            <Circle cx={12} cy={12} r={8} />
            <Circle cx={12} cy={12} r={3} fill={focused ? color : 'transparent'} />
          </>
        );
      default:
        return <Rect x={4} y={4} width={16} height={16} rx={2} />;
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {renderIcon()}
    </Svg>
  );
};

// SVG primitives for tab icons
const Svg: React.FC<React.SVGProps<SVGSVGElement>> = ({ children, ...props }) => (
  <svg {...props}>{children}</svg>
);

const Rect: React.FC<React.SVGProps<SVGRectElement>> = (props) => <rect {...props} />;
const Circle: React.FC<React.SVGProps<SVGCircleElement>> = (props) => <circle {...props} />;
const Path: React.FC<React.SVGProps<SVGPathElement>> = (props) => <path {...props} />;