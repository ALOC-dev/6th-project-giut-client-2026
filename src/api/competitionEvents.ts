export type CompetitionChange = {
  scrapped?: boolean;
  views?: number;
  scraps?: number;
};

type CompetitionChangeListener = (competitionId: string, change: CompetitionChange) => void;

const listeners = new Set<CompetitionChangeListener>();

export function subscribeCompetitionChange(listener: CompetitionChangeListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitCompetitionChange(competitionId: string, change: CompetitionChange) {
  for (const listener of listeners) listener(competitionId, change);
}
