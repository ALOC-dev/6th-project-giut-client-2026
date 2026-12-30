import { TeamActivityFields } from './TeamActivityFields';
import { StepBody } from './TeamCreateParts';
import type { TeamDraftApi } from './useTeamDraft';

type Props = { api: Pick<TeamDraftApi, 'draft' | 'set'> };

export function TeamCreateStepActivity({ api: { draft, set } }: Props) {
  return (
    <StepBody>
      <TeamActivityFields value={draft} onChange={set} />
    </StepBody>
  );
}
