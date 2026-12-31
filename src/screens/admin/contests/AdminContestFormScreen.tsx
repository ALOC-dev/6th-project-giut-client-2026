import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  useCreateAdminCompetition,
  useUpdateAdminCompetition,
  type AdminCompetition,
} from '@/api/admin';
import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';
import { Text } from '@/components/ui';
import { color, radius, shadow, space } from '@/theme';

import { AdminPageHeader } from '../AdminPageHeader';
import { confirmLeaveUnsaved, useUnsavedChangesGuard } from '../unsavedChanges';
import { RequiredMark } from '../ui/AdminField';
import { ContestFormFields } from './ContestFormFields';
import { ContestLinksEditor } from './ContestLinksEditor';
import {
  emptyContestForm,
  hasContestFormErrors,
  isContestFormChanged,
  isContestFormFilled,
  MAX_CONTEST_LINKS,
  toContestForm,
  toUpsertRequest,
  validateContestForm,
  type ContestForm,
  type ContestFormErrors,
} from './contestForm';

// 저장한 뒤 목록 화면에 띄울 안내 (목록 주소의 saved 값)
export type ContestSavedNotice = 'created' | 'updated';

export function getSaveContestErrorMessage(error: unknown, mode: 'create' | 'edit'): string {
  const status = getApiErrorStatus(error);
  if (status === 409) {
    return (
      getApiErrorMessage(error) ??
      (mode === 'create'
        ? '다른 공모전에 이미 등록된 링크예요.'
        : '다른 공모전에 이미 등록된 링크예요.')
    );
  }
  if (status === 404) return '공모전을 찾을 수 없어요. 목록에서 다시 열어주세요.';
  if (status === null) return '인터넷 연결을 확인하고 다시 시도해주세요.';
  return getApiErrorMessage(error) ?? '저장하지 못했어요. 잠시 후 다시 시도해주세요.';
}

// 공모전 등록(competition 없음)과 수정(competition 있음)을 함께 그려요
export function AdminContestFormScreen({ competition }: { competition?: AdminCompetition }) {
  const mode = competition ? 'edit' : 'create';
  const [initial] = useState<ContestForm>(() =>
    competition ? toContestForm(competition) : emptyContestForm(),
  );
  const [form, setForm] = useState<ContestForm>(initial);
  const [errors, setErrors] = useState<ContestFormErrors>({});
  const create = useCreateAdminCompetition();
  const update = useUpdateAdminCompetition();
  const saving = create.isPending || update.isPending;
  const saveError = create.error ?? update.error;

  const changed = isContestFormChanged(initial, form);
  // 입력한 내용이 있으면 메뉴·링크 이동, 새로고침, 탭 닫기 전에 물어봐요
  useUnsavedChangesGuard(changed);
  const ready = isContestFormFilled(form) && (mode === 'create' || changed) && !saving;

  const change = (patch: Partial<ContestForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    create.reset();
    update.reset();
  };

  const backToList = (saved?: ContestSavedNotice) =>
    router.navigate(saved ? { pathname: '/admin/contests', params: { saved } } : '/admin/contests');

  const save = () => {
    if (!ready) return;
    const nextErrors = validateContestForm(form);
    setErrors(nextErrors);
    if (hasContestFormErrors(nextErrors)) return;

    if (competition) {
      // 게시 상태는 수정 API로 바꿀 수 없어서 지금 값을 그대로 보내요
      update.mutate(
        {
          competitionId: competition.id,
          request: toUpsertRequest(form, competition.publicationStatus),
        },
        { onSuccess: () => backToList('updated') },
      );
    } else {
      // 등록 화면은 바로 게시해요 (시안 기준)
      create.mutate(toUpsertRequest(form, 'PUBLISHED'), {
        onSuccess: () => backToList('created'),
      });
    }
  };

  return (
    <>
      <View style={styles.headerBlock}>
        <BackLink
          onPress={() => {
            if (confirmLeaveUnsaved()) backToList();
          }}
        />
        <AdminPageHeader
          title={mode === 'edit' ? '공모전 수정하기' : '공모전 등록하기'}
          description={
            competition
              ? '공모전의 기본 정보와 링크를 고쳐요.'
              : '공모전 정보를 직접 입력해 등록해요.'
          }
          right={
            competition ? (
              <View style={styles.idChip}>
                <Text variant="caption" color="textMuted">
                  공모전 번호
                </Text>
                <Text variant="caption" color="ink" style={styles.idText}>
                  #{competition.id}
                </Text>
              </View>
            ) : undefined
          }
        />
      </View>

      <View style={styles.main}>
        <Card title="기본 정보">
          <ContestFormFields form={form} errors={errors} onChange={change} withLinks={false} />
        </Card>
        <Card title="링크" required right={`${form.links.length} / ${MAX_CONTEST_LINKS}`}>
          <ContestLinksEditor
            links={form.links}
            invalid={Boolean(errors.links)}
            onChange={(links) => change({ links })}
          />
          {errors.links ? (
            <Text variant="caption" color="danger" role="alert">
              {errors.links}
            </Text>
          ) : null}
        </Card>
      </View>

      <View style={styles.footer}>
        {saveError ? (
          <Text variant="caption" color="danger" role="alert" style={styles.center}>
            {getSaveContestErrorMessage(saveError, mode)}
          </Text>
        ) : hasContestFormErrors(errors) ? (
          <Text variant="caption" color="danger" role="alert" style={styles.center}>
            입력한 내용을 다시 확인해주세요.
          </Text>
        ) : null}
        <Pressable
          role="button"
          onPress={save}
          disabled={!ready}
          style={[styles.save, ready ? styles.saveReady : styles.saveOff]}
        >
          <Text variant="button" color={ready ? 'surface' : 'textFaint'}>
            {saving
              ? '저장하는 중…'
              : mode === 'edit'
                ? '수정 내용 저장하기'
                : '등록하고 바로 게시하기'}
          </Text>
        </Pressable>
      </View>
    </>
  );
}

export function BackLink({ onPress }: { onPress: () => void }) {
  return (
    <Pressable role="link" onPress={onPress} style={styles.back}>
      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" aria-hidden>
        <Path
          d="M15 18l-6-6 6-6"
          stroke={color.brandStrong}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <Text variant="label" color="brandStrong">
        공모전 관리
      </Text>
    </Pressable>
  );
}

function Card({
  title,
  required = false,
  right,
  children,
}: {
  title: string;
  required?: boolean;
  right?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.card} role="region" aria-label={title}>
      <View style={styles.cardHead}>
        <Text variant="titleMd" role="heading" aria-level={2}>
          {title}
          {required ? <RequiredMark /> : null}
        </Text>
        {right ? (
          <Text variant="caption" color="textMuted">
            {right}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  headerBlock: { gap: space[2] },
  idChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1.5],
    paddingHorizontal: space[3],
    paddingVertical: space[1.5],
    borderRadius: radius.full,
    backgroundColor: color.surface,
  },
  idText: { fontWeight: '700' },
  back: { flexDirection: 'row', alignItems: 'center', gap: space[1], alignSelf: 'flex-start' },
  main: { gap: space[4] },
  card: {
    gap: space[3.5],
    paddingHorizontal: space[6],
    paddingVertical: space[5],
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    ...shadow.card,
  },
  // 카드 제목 아래에 선을 그어서, 제목과 첫 입력 칸의 이름(제목, 링크 종류 등)이 섞여 보이지 않게 해요
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: space[3.5],
    marginBottom: space[1.5],
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  footer: { gap: space[2] },
  save: {
    height: 52,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveReady: { backgroundColor: color.brand },
  saveOff: { backgroundColor: color.line },
  center: { textAlign: 'center' },
});
