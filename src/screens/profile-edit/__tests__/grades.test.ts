import { formatGrade } from '../grades';

describe('formatGrade', () => {
  it('1~4는 해당 학년으로 보여준다', () => {
    expect(formatGrade(1)).toBe('1학년');
    expect(formatGrade(4)).toBe('4학년');
  });

  it('5는 5학년+, 6은 졸업으로 보여준다', () => {
    expect(formatGrade(5)).toBe('5학년+');
    expect(formatGrade(6)).toBe('졸업');
  });
});
