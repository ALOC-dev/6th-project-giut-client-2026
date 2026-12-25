export const MAX_SKILLS = 10;
export const MAX_SKILL_NAME_LENGTH = 20;

// 같은 기술인지 비교할 때 대소문자와 띄어쓰기는 무시해요 (예: 'react native' = 'React Native')
export function normalizeSkillName(name: string) {
  return name.replace(/\s/g, '').toLowerCase();
}
