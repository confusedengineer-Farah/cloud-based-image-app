// Tab Icons - Using react-native-svg for proper SVG rendering

import React from 'react';
import Svg, { Path, Rect, Circle } from 'react-native-svg';

interface TabIconProps {
  focused: boolean;
  color: string;
}

export const TabIcons = {
  Photos: ({ focused, color }: TabIconProps) => (
    <Svg width={focused ? 26 : 24} height={focused ? 26 : 24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={focused ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={3} width={18} height={14} rx={2} />
      <Circle cx={9} cy={8.5} r={1.5} fill={focused ? color : 'transparent'} />
      <Circle cx={16.5} cy={6.5} r={1.5} fill={focused ? color : 'transparent'} />
    </Svg>
  ),

  Albums: ({ focused, color }: TabIconProps) => (
    <Svg width={focused ? 26 : 24} height={focused ? 26 : 24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={focused ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={4} y={5} width={10} height={10} rx={2} />
      <Rect x={10} y={9} width={10} height={10} rx={2} />
      <Circle cx={5.5} cy={15.5} r={1.5} fill={focused ? color : 'transparent'} />
      <Circle cx={11.5} cy={19.5} r={1.5} fill={focused ? color : 'transparent'} />
    </Svg>
  ),

  Upload: ({ focused, color }: TabIconProps) => (
    <Svg width={focused ? 26 : 24} height={focused ? 26 : 24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={focused ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 4v16M7 15l5 5 5-5" />
      <Rect x={4} y={22} width={16} height={2} rx={1} />
    </Svg>
  ),

  Settings: ({ focused, color }: TabIconProps) => (
    <Svg width={focused ? 26 : 24} height={focused ? 26 : 24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={focused ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={12} r={8} />
      <Circle cx={12} cy={12} r={3} fill={focused ? color : 'transparent'} />
    </Svg>
  ),
};