import type { ActivityHistoryRequest } from '@/api/activity-history';
import type { ActivityCategory, ActivityHistory } from '@/api/profile';

// 서버 최대 길이
export const MAX_ACTIVITY_TEXT_LENGTH = 100;

// 화면에 나오는 순서
export const ACTIVITY_CATEGORIES: readonly { value: ActivityCategory; label: string }[] = [
  { value: 'AWARD', label: '수상' },
  { value: 'EXTERNAL_ACTIVITY', label: '대외활동' },
  { value: 'CLUB', label: '동아리' },
  { value: 'INTERNSHIP', label: '인턴' },
  { value: 'CERTIFICATION', label: '자격증' },
];

export type ActivityHistoryForm = {
  category: ActivityCategory | null;
  title: string;
  organization: string;
  startMonth: string | null; // 'YYYY-MM'
  endMonth: string | null; // 'YYYY-MM'
};

export function createEmptyActivityHistoryForm(): ActivityHistoryForm {
  return { category: null, title: '', organization: '', startMonth: null, endMonth: null };
}

// 수정 화면에 채울 기존 값
export function toActivityHistoryForm(history: ActivityHistory): ActivityHistoryForm {
  return {
    category: history.category,
    title: history.title,
    organization: history.organization,
    startMonth: history.startMonth,
    endMonth: history.endMonth,
  };
}

// 처음 값에서 바뀐 게 있는지 (수정 화면). 제목과 주최 기관은 앞뒤 공백만 바뀌면 같다고 봐요
export function isActivityHistoryFormChanged(
  initial: ActivityHistoryForm,
  form: ActivityHistoryForm,
) {
  return (
    initial.category !== form.category ||
    initial.title.trim() !== form.title.trim() ||
    initial.organization.trim() !== form.organization.trim() ||
    initial.startMonth !== form.startMonth ||
    initial.endMonth !== form.endMonth
  );
}

// 수상, 자격증은 한 시점이라 끝 날짜를 고르지 않고 시작 날짜와 같게 둬요
export function isSingleMonthCategory(category: ActivityCategory | null) {
  return category === 'AWARD' || category === 'CERTIFICATION';
}

// 'YYYY-MM'은 글자 순서가 날짜 순서와 같아요
const isBefore = (a: string, b: string) => a < b;

export function changeCategory(
  form: ActivityHistoryForm,
  category: ActivityCategory,
): ActivityHistoryForm {
  return {
    ...form,
    category,
    // 수상, 자격증으로 바꾸면 따로 골랐던 끝 날짜를 시작 날짜에 맞춰요
    endMonth: isSingleMonthCategory(category) ? form.startMonth : form.endMonth,
  };
}

export function changeStartMonth(form: ActivityHistoryForm, month: string): ActivityHistoryForm {
  if (isSingleMonthCategory(form.category)) return { ...form, startMonth: month, endMonth: month };
  // 끝 날짜가 새 시작 날짜보다 앞서면 끝 날짜를 비워서 다시 고르게 해요
  const endMonth = form.endMonth && isBefore(form.endMonth, month) ? null : form.endMonth;
  return { ...form, startMonth: month, endMonth };
}

export function changeEndMonth(form: ActivityHistoryForm, month: string): ActivityHistoryForm {
  if (isSingleMonthCategory(form.category)) return form;
  if (form.startMonth && isBefore(month, form.startMonth)) return form;
  return { ...form, endMonth: month };
}

// 모든 값을 채웠는지. 제목과 주최 기관은 공백만 있으면 빈 값으로 봐요
export function canSubmitActivityHistory(form: ActivityHistoryForm) {
  return (
    form.category !== null &&
    form.title.trim() !== '' &&
    form.organization.trim() !== '' &&
    form.startMonth !== null &&
    form.endMonth !== null &&
    !isBefore(form.endMonth, form.startMonth)
  );
}

// 하나라도 입력했는지 (나가기 확인 창을 띄울지)
export function hasActivityHistoryInput(form: ActivityHistoryForm) {
  return (
    form.category !== null ||
    form.title.trim() !== '' ||
    form.organization.trim() !== '' ||
    form.startMonth !== null ||
    form.endMonth !== null
  );
}

// 보내기 전에 앞뒤 공백을 지워요. canSubmitActivityHistory가 true일 때만 불러요
export function toActivityHistoryRequest(form: ActivityHistoryForm): ActivityHistoryRequest {
  if (!form.category || !form.startMonth || !form.endMonth) {
    throw new Error('activity history form is not complete');
  }
  return {
    category: form.category,
    title: form.title.trim(),
    organization: form.organization.trim(),
    startMonth: form.startMonth,
    endMonth: form.endMonth,
  };
}

// '2025-03' → '2025.03'
export function formatActivityMonth(month: string) {
  return month.replace('-', '.');
}
