import { router, useLocalSearchParams } from 'expo-router';

import { LockedTeamHeader, MyTeamTab } from '@/screens/myteam';
import { VerifiedTab } from '@/verification';

const firstParam = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

export default function TeamRoute() {
  return (
    <VerifiedTab tab="team" header={<LockedTeamHeader />}>
      <TeamContent />
    </VerifiedTab>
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
