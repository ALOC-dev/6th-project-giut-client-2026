import { formatApiGrade, fromApiGrade, toApiGrade } from '../grades';

describe('학년 값 변환', () => {
  it('서버 5(졸업)는 화면의 졸업(6)으로 바꾼다', () => {
    expect(fromApiGrade(3)).toBe(3);
    expect(fromApiGrade(5)).toBe(6);
  });

  it('화면의 졸업(6)은 서버 5로 보낸다', () => {
    expect(toApiGrade(4)).toBe(4);
    expect(toApiGrade(6)).toBe(5);
  });

  it('서버에 값이 없는 5학년+는 4로 보낸다', () => {
    expect(toApiGrade(5)).toBe(4);
  });

  it('졸업생을 다시 저장해도 졸업으로 남는다', () => {
    expect(toApiGrade(fromApiGrade(5))).toBe(5);
  });

  it('서버 값을 화면 글자로 바꾼다', () => {
    expect(formatApiGrade(2)).toBe('2학년');
    expect(formatApiGrade(5)).toBe('졸업');
  });
});
