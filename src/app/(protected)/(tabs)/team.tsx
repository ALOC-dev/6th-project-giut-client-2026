import { router, useLocalSearchParams } from 'expo-router';

import { MyTeamTab } from '@/screens/myteam';
import { LockedTab, LockedTabTitle, useVerificationLock } from '@/verification';

const firstParam = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

export default function TeamRoute() {
  // 학생 인증 전에는 서버가 데이터를 주지 않아서, 화면을 띄우지 않고 안내만 보여줘요
  const locked = useVerificationLock();
  return locked ? (
    <LockedTab tab="team" header={<LockedTabTitle title="내 팀" />} />
  ) : (
    <TeamContent />
  );
}

function TeamContent() {
  // 알림에서 들어오면 그 팀을 열어요. focus는 같은 팀을 다시 열 때도 바뀌는 값이에요
  const params = useLocalSearchParams<{ teamId?: string | string[]; focus?: string | string[] }>();

  return (
    <MyTeamTab
      focusTeamId={firstParam(params.teamId)}
      focusKey={firstParam(params.focus)}
      onBrowseContests={() => router.navigate('/contest')}
      onOpenTeam={(id) => router.push({ pathname: '/team/[id]', params: { id } })}
    />
  );
}
