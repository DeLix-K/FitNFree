import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

// A small, consistent outline icon set (24x24 grid, 2px round stroke) drawn with
// react-native-svg, so screens don't have to use emoji as structural icons
// (emoji change shape per platform and can't follow theme colours).
//
// Most shapes are from Feather (MIT, Cole Bemis); the flame is from Lucide (ISC);
// dumbbell and apple are drawn for this app. Only Path / Circle / Rect are used,
// the primitives Expo's react-native-svg page documents.

type Shape =
  | { kind: 'path'; d: string }
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'rect'; x: number; y: number; width: number; height: number; rx?: number };

const path = (d: string): Shape => ({ kind: 'path', d });
const circle = (cx: number, cy: number, r: number): Shape => ({ kind: 'circle', cx, cy, r });

export const ICONS = {
  flame: [
    path(
      'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'
    ),
  ],
  award: [circle(12, 8, 7), path('M8.21 13.89L7 23l5-3 5 3-1.21-9.12')],
  watch: [
    circle(12, 12, 7),
    path('M12 9v3l1.5 1.5'),
    path(
      'M16.51 17.35l-.35 3.83a2 2 0 0 1-2 1.82H9.83a2 2 0 0 1-2-1.82l-.35-3.83m.01-10.7l.35-3.83A2 2 0 0 1 9.83 1h4.35a2 2 0 0 1 2 1.82l.35 3.83'
    ),
  ],
  moon: [path('M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z')],
  dumbbell: [path('M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11')],
  calendar: [{ kind: 'rect', x: 3, y: 4, width: 18, height: 18, rx: 2 } as Shape, path('M16 2v4M8 2v4M3 10h18')],
  apple: [
    path(
      'M12 8c-1.6-1.6-5.4-2-6.8 1.6-1.2 3.2.3 7.4 2.6 9.9 1.3 1.4 2.6 1.3 4.2.4 1.6.9 2.9 1 4.2-.4 2.3-2.5 3.8-6.7 2.6-9.9C17.4 6 13.6 6.4 12 8z'
    ),
    path('M12 8c0-2 1-3.6 3-4.5'),
  ],
  bag: [path('M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z'), path('M3 6h18'), path('M16 10a4 4 0 0 1-8 0')],
  trending: [path('M23 6l-9.5 9.5-5-5L1 18'), path('M17 6h6v6')],
  clock: [circle(12, 12, 10), path('M12 6v6l4 2')],
  user: [path('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'), circle(12, 7, 4)],
  pin: [path('M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'), circle(12, 10, 3)],
  heart: [
    path(
      'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z'
    ),
  ],
  chat: [
    path(
      'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z'
    ),
  ],
  arrowRight: [path('M5 12h14'), path('M12 5l7 7-7 7')],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof ICONS;

// Sizes as tokens, so icons across the app stay on one rhythm.
export const ICON_SIZE = { sm: 18, md: 24, lg: 28 } as const;

// Decorative by default: icons sit beside visible text, so screen readers should
// skip them. Put the meaning in the parent control's accessibilityLabel.
export default function Icon({
  name,
  size = ICON_SIZE.md,
  color = '#ffffff',
  strokeWidth = 2,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  return (
    // aria-hidden (supported by React Native 0.71+ and the web) on a wrapper View keeps
    // the icon out of the accessibility tree without warnings on either platform.
    <View aria-hidden>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {(ICONS[name] as readonly Shape[]).map((s, i) =>
          s.kind === 'path' ? (
            <Path key={i} d={s.d} />
          ) : s.kind === 'circle' ? (
            <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} />
          ) : (
            <Rect key={i} x={s.x} y={s.y} width={s.width} height={s.height} rx={s.rx} />
          )
        )}
      </Svg>
    </View>
  );
}
