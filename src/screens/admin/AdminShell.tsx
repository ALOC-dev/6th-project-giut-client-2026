import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { logoutAdmin, type AdminSession } from '@/api/admin';
import { GiutMark } from '@/components/brand/GiutMark';
import { Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { AdminAvatarIcon, AdminNavIcon } from './AdminIcons';
import { ADMIN_NAV, isAdminNavActive } from './adminNav';
import { confirmLeaveUnsaved } from './unsavedChanges';

const SIDEBAR_WIDTH = 240;

export function AdminShell({ session, children }: { session: AdminSession; children: ReactNode }) {
  const pathname = usePathname();

  return (
    <View style={styles.root}>
      <View style={styles.sidebar} role="navigation" aria-label="관리자 메뉴">
        <View style={styles.logo}>
          <GiutMark width={28} accessible={false} />
          <Text variant="titleLg" color="brand">
            기웃
          </Text>
          <View style={styles.adminBadge}>
            <Text style={styles.adminBadgeText} color="textSecondary">
              관리자
            </Text>
          </View>
        </View>

        <View style={styles.nav}>
          {ADMIN_NAV.map((group) => (
            <View key={group.label} style={styles.navGroup}>
              <Text variant="caption" color="textMuted" style={styles.navGroupLabel}>
                {group.label}
              </Text>
              {group.items.map((item) => {
                const active = isAdminNavActive(pathname, item);
                const tint = active ? color.brandStrong : color.textBody;
                return (
                  <Pressable
                    key={item.path}
                    role="link"
                    onPress={() => {
                      if (confirmLeaveUnsaved()) router.navigate(item.href);
                    }}
                    aria-current={active ? 'page' : undefined}
                    style={({ hovered }) => [
                      styles.navItem,
                      active ? styles.navItemActive : hovered ? styles.navItemHover : null,
                    ]}
                  >
                    <AdminNavIcon name={item.icon} tint={tint} />
                    <Text
                      variant="body"
                      style={[styles.navItemLabel, { fontWeight: active ? '700' : '600' }]}
                      color={tint}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <View style={styles.account}>
          <View style={styles.avatar}>
            <AdminAvatarIcon />
          </View>
          <View style={styles.accountText}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {session.nickname || '운영 관리자'}
            </Text>
            <Text variant="caption" color="textMuted" numberOfLines={1}>
              {session.email}
            </Text>
          </View>
          <Press
            scaleOnPress={false}
            onPress={() => {
              if (confirmLeaveUnsaved()) void logoutAdmin();
            }}
            accessibilityRole="button"
            style={styles.logout}
          >
            <Text variant="caption" color="textMuted">
              로그아웃
            </Text>
          </Press>
        </View>
      </View>

      <ScrollView style={styles.main} contentContainerStyle={styles.mainContent}>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    minHeight: '100%',
    backgroundColor: color.surfaceSunken,
  },
  sidebar: {
    width: SIDEBAR_WIDTH,
    gap: 22,
    paddingTop: 22,
    paddingHorizontal: space[3],
    paddingBottom: space[5],
    borderRightWidth: 1,
    borderRightColor: color.lineSoft,
    backgroundColor: color.surface,
  },
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[2.5],
  },
  adminBadge: {
    paddingHorizontal: space[1.5],
    paddingVertical: 3,
    borderRadius: radius.xs,
    backgroundColor: color.surfaceMuted,
  },
  adminBadgeText: { fontSize: 11, lineHeight: 14, fontWeight: '800' },
  nav: { gap: space[4.5] },
  navGroup: { gap: space[0.5] },
  navGroupLabel: { paddingHorizontal: space[2.5], paddingBottom: space[1.5], fontWeight: '700' },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2.5],
    height: 40,
    paddingHorizontal: space[2.5],
    borderRadius: radius.md,
  },
  navItemActive: { backgroundColor: color.brandTint },
  navItemHover: { backgroundColor: color.surfaceSubtle },
  navItemLabel: { flex: 1 },
  account: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2.5],
    paddingTop: space[3],
    paddingHorizontal: space[2.5],
    borderTopWidth: 1,
    borderTopColor: color.lineSoft,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.brandTint,
  },
  accountText: { flex: 1, minWidth: 0 },
  logout: { paddingVertical: space[1.5], paddingHorizontal: space[1] },
  main: { flex: 1 },
  mainContent: {
    gap: space[5],
    paddingTop: space[7],
    paddingHorizontal: 36,
    paddingBottom: 56,
  },
});
