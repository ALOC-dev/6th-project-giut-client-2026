import { router } from 'expo-router';

import { MyTeamTab } from '@/screens/myteam';

export default function TeamRoute() {
  return (
    <MyTeamTab
      onBrowseContests={() => router.navigate('/contest')}
      onOpenTeam={(id) => router.push({ pathname: '/team/[id]', params: { id } })}
    />
  );
}
