import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Press, Text } from '@/components/ui';
import type { RoleKey } from '@/screens/teams/team';
import { color, radius, role, space } from '@/theme';

import { styles as cardStyles } from './TeamCards.styles';

// 버튼 높이. 누르는 영역은 Press의 touchSize로 44까지 넓혀요
const ACTION_HEIGHT = 32;

export type InviteRoleOption = {
  roleCode: string;
  label: string;
  role: RoleKey;
  remaining: number;
};

export type InviteLinkItem = {
  id: number;
  label: string;
  role: RoleKey;
  expiresIn: string;
  url?: string;
};

type InviteLinkSectionProps = {
  recruiting: boolean;
  options: InviteRoleOption[];
  links: InviteLinkItem[];
  creatingRoleCode: string | null;
  revokingId: number | null;
  onCreate: (roleCode: string) => void;
  onCopy: (url: string) => void;
  onShare: (url: string) => void;
  onRevoke: (id: number) => void;
};

export function InviteLinkSection({
  recruiting,
  options,
  links,
  creatingRoleCode,
  revokingId,
  onCreate,
  onCopy,
  onShare,
  onRevoke,
}: InviteLinkSectionProps) {
  const busy = creatingRoleCode !== null;

  return (
    <View style={cardStyles.detailSection}>
      <Text variant="titleMd">초대 링크</Text>
      <Text variant="caption" color="textMuted" style={styles.description}>
        링크 하나로 한 명이 바로 합류해요. 만든 뒤 24시간 동안 쓸 수 있어요.
      </Text>

      {!recruiting ? (
        <Text variant="caption" color="textSecondary" style={styles.notice}>
          모집이 마감돼서 링크를 만들 수 없어요.
        </Text>
      ) : options.length === 0 ? (
        <Text variant="caption" color="textSecondary" style={styles.notice}>
          모든 자리가 찼어요.
        </Text>
      ) : (
        <View style={styles.list}>
          {options.map((option) => {
            const creating = creatingRoleCode === option.roleCode;
            return (
              <View key={option.roleCode} style={styles.row}>
                <View style={[styles.dot, { backgroundColor: role[option.role].base }]} />
                <View style={styles.copy}>
                  <Text variant="label" numberOfLines={1}>
                    {option.label}
                  </Text>
                  <Text variant="meta" color="textMuted">
                    {option.remaining}자리 남음
                  </Text>
                </View>
                <Press
                  onPress={() => onCreate(option.roleCode)}
                  disabled={busy}
                  touchSize={ACTION_HEIGHT}
                  accessibilityRole="button"
                  accessibilityLabel={`${option.label} 초대 링크 만들기`}
                  accessibilityState={{ disabled: busy, busy: creating }}
                  style={[
                    styles.action,
                    styles.primaryAction,
                    busy && !creating && styles.disabled,
                  ]}
                >
                  {creating ? (
                    <ActivityIndicator size="small" color={color.surface} />
                  ) : (
                    <Text variant="caption" color="surface">
                      링크 만들기
                    </Text>
                  )}
                </Press>
              </View>
            );
          })}
        </View>
      )}

      {links.length > 0 ? (
        <>
          <Text variant="caption" color="textMuted" style={styles.linksTitle}>
            사용할 수 있는 링크 {links.length}
          </Text>
          <View style={styles.list}>
            {links.map((link) => {
              const revoking = revokingId === link.id;
              return (
                <View key={link.id} style={styles.row}>
                  <View style={[styles.dot, { backgroundColor: role[link.role].base }]} />
                  <View style={styles.copy}>
                    <Text variant="label" numberOfLines={1}>
                      {link.label}
                    </Text>
                    <Text variant="meta" color="textMuted" numberOfLines={1}>
                      {link.url ? link.expiresIn : `${link.expiresIn} · 주소는 만들 때만 보여요`}
                    </Text>
                  </View>
                  {link.url ? (
                    <>
                      <LinkAction
                        label="복사"
                        accessibilityLabel={`${link.label} 초대 링크 복사`}
                        onPress={() => onCopy(link.url!)}
                      />
                      <LinkAction
                        label="공유"
                        accessibilityLabel={`${link.label} 초대 링크 공유`}
                        onPress={() => onShare(link.url!)}
                      />
                    </>
                  ) : null}
                  <LinkAction
                    label="폐기"
                    danger
                    loading={revoking}
                    disabled={revokingId !== null}
                    accessibilityLabel={`${link.label} 초대 링크 폐기`}
                    onPress={() => onRevoke(link.id)}
                  />
                </View>
              );
            })}
          </View>
        </>
      ) : null}
    </View>
  );
}

function LinkAction({
  label,
  accessibilityLabel,
  danger = false,
  loading = false,
  disabled = false,
  onPress,
}: {
  label: string;
  accessibilityLabel: string;
  danger?: boolean;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      touchSize={ACTION_HEIGHT}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, busy: loading }}
      style={[styles.action, disabled && !loading && styles.disabled]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color.textMuted} />
      ) : (
        <Text variant="caption" style={{ color: danger ? color.danger : color.ink }}>
          {label}
        </Text>
      )}
    </Press>
  );
}

const styles = StyleSheet.create({
  description: { marginTop: space[1] },
  notice: {
    marginTop: space[3],
    padding: space[4],
    borderRadius: radius.lg,
    backgroundColor: color.surface,
  },
  list: { marginTop: space[3], gap: space[2] },
  linksTitle: { marginTop: space[4], paddingLeft: space[0.5] },
  row: {
    minHeight: 60,
    paddingVertical: space[2.5],
    paddingLeft: space[4],
    paddingRight: space[2.5],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    borderRadius: radius.lg,
    backgroundColor: color.surface,
  },
  dot: { width: 8, height: 8, borderRadius: radius.full },
  copy: { flex: 1, gap: space[0.5] },
  action: {
    minWidth: 44,
    height: ACTION_HEIGHT,
    paddingHorizontal: space[2.5],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: color.surfaceMuted,
  },
  primaryAction: { paddingHorizontal: space[3], backgroundColor: color.brand },
  disabled: { opacity: 0.4 },
});
