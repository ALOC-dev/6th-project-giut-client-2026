import {
  canSubmitActivityHistory,
  changeCategory,
  changeEndMonth,
  changeStartMonth,
  createEmptyActivityHistoryForm,
  formatActivityMonth,
  hasActivityHistoryInput,
  isActivityHistoryFormChanged,
  toActivityHistoryForm,
  toActivityHistoryRequest,
  type ActivityHistoryForm,
} from '../activityHistoryForm';

const filled: ActivityHistoryForm = {
  category: 'CLUB',
  title: ' ALOC ',
  organization: ' 학교 ',
  startMonth: '2024-03',
  endMonth: '2025-02',
};

describe('activity history form', () => {
  it('fills the end month with the start month for awards and certifications', () => {
    const award = changeCategory(createEmptyActivityHistoryForm(), 'AWARD');

    expect(changeStartMonth(award, '2025-03')).toMatchObject({
      startMonth: '2025-03',
      endMonth: '2025-03',
    });
  });

  it('does not let awards and certifications pick their own end month', () => {
    const certification = { ...filled, category: 'CERTIFICATION' as const, endMonth: '2024-03' };

    expect(changeEndMonth(certification, '2025-01')).toBe(certification);
  });

  it('matches the end month to the start month when switching to an award', () => {
    expect(changeCategory(filled, 'AWARD')).toMatchObject({
      category: 'AWARD',
      startMonth: '2024-03',
      endMonth: '2024-03',
    });
    // 다른 카테고리로 바꾸면 끝 날짜는 그대로예요
    expect(changeCategory(filled, 'INTERNSHIP').endMonth).toBe('2025-02');
  });

  it('keeps the end month from being before the start month', () => {
    // 시작 날짜를 끝 날짜 뒤로 옮기면 끝 날짜를 비워요
    expect(changeStartMonth(filled, '2025-05').endMonth).toBeNull();
    expect(changeStartMonth(filled, '2024-01').endMonth).toBe('2025-02');
    // 시작 날짜보다 앞선 끝 날짜는 고를 수 없어요
    expect(changeEndMonth(filled, '2024-01')).toBe(filled);
    expect(changeEndMonth(filled, '2024-03').endMonth).toBe('2024-03');
  });

  it('can submit only when everything is filled', () => {
    expect(canSubmitActivityHistory(filled)).toBe(true);
    expect(canSubmitActivityHistory({ ...filled, category: null })).toBe(false);
    expect(canSubmitActivityHistory({ ...filled, title: '   ' })).toBe(false);
    expect(canSubmitActivityHistory({ ...filled, organization: '' })).toBe(false);
    expect(canSubmitActivityHistory({ ...filled, startMonth: null })).toBe(false);
    expect(canSubmitActivityHistory({ ...filled, endMonth: null })).toBe(false);
  });

  it('knows when something was entered', () => {
    expect(hasActivityHistoryInput(createEmptyActivityHistoryForm())).toBe(false);
    expect(hasActivityHistoryInput({ ...createEmptyActivityHistoryForm(), title: '  ' })).toBe(
      false,
    );
    expect(hasActivityHistoryInput({ ...createEmptyActivityHistoryForm(), title: 'A' })).toBe(true);
    expect(hasActivityHistoryInput({ ...createEmptyActivityHistoryForm(), category: 'CLUB' })).toBe(
      true,
    );
  });

  it('trims the text before sending', () => {
    expect(toActivityHistoryRequest(filled)).toEqual({
      category: 'CLUB',
      title: 'ALOC',
      organization: '학교',
      startMonth: '2024-03',
      endMonth: '2025-02',
    });
  });

  it('shows a month as year.month', () => {
    expect(formatActivityMonth('2025-03')).toBe('2025.03');
  });

  it('fills the form from a saved history and knows when it changed', () => {
    const initial = toActivityHistoryForm({
      id: 1,
      category: 'CLUB',
      categoryName: '동아리',
      title: 'ALOC',
      organization: '학교',
      startMonth: '2024-03',
      endMonth: '2025-02',
    });

    expect(initial).toEqual({
      category: 'CLUB',
      title: 'ALOC',
      organization: '학교',
      startMonth: '2024-03',
      endMonth: '2025-02',
    });
    expect(isActivityHistoryFormChanged(initial, { ...initial })).toBe(false);
    // 앞뒤 공백만 바뀌면 같다고 봐요
    expect(isActivityHistoryFormChanged(initial, { ...initial, title: ' ALOC ' })).toBe(false);
    expect(isActivityHistoryFormChanged(initial, { ...initial, title: 'ALOC 2기' })).toBe(true);
    expect(isActivityHistoryFormChanged(initial, { ...initial, category: 'INTERNSHIP' })).toBe(
      true,
    );
    expect(isActivityHistoryFormChanged(initial, { ...initial, endMonth: '2025-03' })).toBe(true);
  });
});
