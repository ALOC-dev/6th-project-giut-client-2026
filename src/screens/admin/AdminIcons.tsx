import Svg, { Circle, Path } from 'react-native-svg';

import { color } from '@/theme';

export type AdminNavIconName = 'contests' | 'failures' | 'reports' | 'users';

// 관리자 디자인(giut-admin)의 메뉴 아이콘 선 모양을 그대로 옮겼어요
const NAV_ICON_PATHS: Record<AdminNavIconName, string[]> = {
  contests: [
    'M8 4h8v5a4 4 0 0 1-8 0z',
    'M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4',
    'M12 13v4M8.5 20h7',
  ],
  failures: ['M12 3 2 20h20z', 'M12 10v4M12 17.2v.1'],
  reports: ['M5 21V4M5 4h11l-2 4 2 4H5'],
  users: [
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    'M2 21a7 7 0 0 1 14 0',
    'M17 4.5a3.5 3.5 0 0 1 0 6.5M22 21a6 6 0 0 0-4-5.6',
  ],
};

export function AdminNavIcon({
  name,
  tint,
  size = 18,
}: {
  name: AdminNavIconName;
  tint: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      {NAV_ICON_PATHS[name].map((d) => (
        <Path
          key={d}
          d={d}
          stroke={tint}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

export function AdminAvatarIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Circle cx={12} cy={8} r={4} fill={color.brand} />
      <Path d="M4 21a8 8 0 0 1 16 0z" fill={color.brand} />
    </Svg>
  );
}
