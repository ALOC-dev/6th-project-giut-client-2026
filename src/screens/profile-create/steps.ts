// 프로필 만들기 단계. 완성 화면은 단계 수에 들어가지 않아요
// TODO: 시안 확정 문구로 교체 (설명 문구는 시안 이미지에서 옮긴 임시 문구)
export const PROFILE_CREATE_STEPS = [
  {
    key: 'name',
    title: '어떻게 불러드릴까요?',
    description: '이름은 나중에 바꿀 수 없으니 꼭 확인해주세요. ',
  },
  {
    key: 'department',
    title: '어느 학과, 몇 학년인가요?',
    description: '학과는 선택하면 나중에 바꿀 수 없으니 꼭 확인해주세요. ',
  },
  {
    key: 'role',
    title: '팀에서 어떤 역할을 맡나요?',
    description:
      '세부 역할은 최대 3개까지 고를 수 있어요.\n가장 처음으로 고른 역할이 대표역할이 돼요.',
  },
  {
    key: 'skill',
    title: '다룰 수 있는 기술을 골라주세요',
    description: '선택지에 없는 기술은 직접 추가할 수 있어요.',
    skippable: true,
  },
  { key: 'bio', title: '나를 짧게 소개해볼까요?', skippable: true },
  {
    key: 'photo',
    title: '마지막이에요!',
    description: '프로필 사진이 없으면 고른 역할의 색으로\n기본 프로필이 만들어져요.',
  },
] as const satisfies readonly {
  key: string;
  title: string;
  description?: string;
  skippable?: boolean;
}[];

export type ProfileCreateStep = (typeof PROFILE_CREATE_STEPS)[number];
export type ProfileCreateStepKey = ProfileCreateStep['key'];

export const STEP_COUNT = PROFILE_CREATE_STEPS.length;
