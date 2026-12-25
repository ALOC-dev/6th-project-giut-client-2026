import { emitCompetitionChange, subscribeCompetitionChange } from '../competitionEvents';

describe('competitionEvents', () => {
  it('구독 중인 곳에 변경을 알리고, 구독을 해제하면 더 알리지 않는다', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeCompetitionChange(listener);

    emitCompetitionChange('31', { scrapped: true });
    unsubscribe();
    emitCompetitionChange('31', { views: 10 });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith('31', { scrapped: true });
  });
});
