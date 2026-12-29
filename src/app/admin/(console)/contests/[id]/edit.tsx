import { useLocalSearchParams } from 'expo-router';

import { AdminContestEditScreen } from '@/screens/admin/contests/AdminContestEditScreen';

export default function AdminContestEditRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const competitionId = Number(id);
  return (
    <AdminContestEditScreen
      competitionId={
        Number.isSafeInteger(competitionId) && competitionId > 0 ? competitionId : null
      }
    />
  );
}
