import type { Href } from 'expo-router';

import type { AdminNavIconName } from './AdminIcons';

export type AdminNavItem = {
  href: Href;
  path: string;
  label: string;
  icon: AdminNavIconName;
};

export type AdminNavGroup = {
  label: string;
  items: AdminNavItem[];
};

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: '공모전',
    items: [
      { href: '/admin/contests', path: '/admin/contests', label: '공모전 관리', icon: 'contests' },
      {
        href: '/admin/ingestion-failures',
        path: '/admin/ingestion-failures',
        label: '수집 실패',
        icon: 'failures',
      },
    ],
  },
  {
    label: '사용자',
    items: [
      { href: '/admin/reports', path: '/admin/reports', label: '프로필 신고', icon: 'reports' },
      { href: '/admin/users', path: '/admin/users', label: '사용자 관리', icon: 'users' },
    ],
  },
];

// 하위 주소(/admin/contests/12 등)에 있어도 해당 메뉴를 켜요
export function isAdminNavActive(pathname: string, item: AdminNavItem) {
  return pathname === item.path || pathname.startsWith(`${item.path}/`);
}
