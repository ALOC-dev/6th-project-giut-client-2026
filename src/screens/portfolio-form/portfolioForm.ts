import type { CreatePortfolioItemRequest } from '@/api/portfolio';
import type { PortfolioItem, ProfileTag } from '@/api/profile';
// 화면 전체를 불러오지 않도록 index 대신 파일에서 바로 가져와요
import {
  MAX_DETAIL_ROLES,
  ROLE_KEYS,
  type RoleOptions,
  type RoleSelection,
} from '@/screens/profile-edit/roles';

// 포트폴리오 추가(나중에 수정) 화면의 입력 규칙
export const MAX_PHOTOS = 3; // 서버 제한
export const MAX_TITLE_LENGTH = 40; // 서버는 100자까지 받지만 시안대로 40자
export const MAX_DESCRIPTION_LENGTH = 1000; // 서버는 10000자까지 받지만 시안대로 1000자
export const MAX_CAPTION_LENGTH = 200; // 서버 제한. 설명 앞부분을 잘라서 만들어요
export const MAX_PORTFOLIO_SKILLS = 5; // 서버 제한
export const MAX_LINKS = 5; // 서버 제한
export const DEFAULT_TEAM_SIZE = 4; // 팀을 고르면 처음 보이는 인원
export const MIN_TEAM_SIZE = 2; // 팀은 2명부터. 혼자면 개인으로 골라요
export const MAX_TEAM_SIZE = 99; // 화면에 두 자리까지만 보여요

export type Participation = 'SOLO' | 'TEAM';

// 화면에서 입력 중인 값
export type PortfolioForm = {
  // 사진. 첫 번째가 카드 대표 사진
  // 새로 고른 사진은 휴대폰 안의 경로, 수정할 때 원래 있던 사진은 이미 올린 주소(https)예요
  photos: string[];
  title: string;
  startDate: string | null; // 'YYYY-MM-DD'
  endDate: string | null; // 'YYYY-MM-DD'. 진행 중이면 null
  ongoing: boolean;
  participation: Participation;
  teamSize: number; // 팀일 때 인원. 개인이면 보내지 않고 1로 보내요
  roleSelection: RoleSelection;
  skills: ProfileTag[];
  description: string;
  links: string[]; // 입력칸마다 하나. 빈 칸은 보내지 않아요
};

// 처음 상태. 링크는 입력칸 하나가 열린 채로 시작해요 (시안)
export function createEmptyPortfolioForm(): PortfolioForm {
  return {
    photos: [],
    title: '',
    startDate: null,
    endDate: null,
    ongoing: false,
    participation: 'TEAM',
    teamSize: DEFAULT_TEAM_SIZE,
    roleSelection: { primaryKeys: [], roles: [] },
    skills: [],
    description: '',
    links: [''],
  };
}

// 수정 화면의 처음 상태. 서버에 저장된 포트폴리오를 입력 폼 값으로 바꿔요
// roleOptions: 서버의 큰 역할별 세부 역할. 세부 역할이 속한 큰 역할을 펼친 채로 시작해요
export function toPortfolioForm(item: PortfolioItem, roleOptions: RoleOptions): PortfolioForm {
  const roles = item.roles.map(({ code }) => code).slice(0, MAX_DETAIL_ROLES);
  const isTeam = item.teamSize !== null && item.teamSize >= MIN_TEAM_SIZE;
  return {
    photos: item.imageUrls.slice(0, MAX_PHOTOS),
    title: item.title,
    startDate: item.projectStartDate,
    endDate: item.projectEndDate,
    // 시작일만 있고 종료일이 없으면 진행 중으로 저장한 거예요
    ongoing: item.projectStartDate !== null && item.projectEndDate === null,
    participation: isTeam ? 'TEAM' : 'SOLO',
    // 개인이면 팀으로 바꿨을 때 보일 기본 인원을 둬요
    teamSize: isTeam
      ? Math.min(item.teamSize ?? DEFAULT_TEAM_SIZE, MAX_TEAM_SIZE)
      : DEFAULT_TEAM_SIZE,
    roleSelection: {
      primaryKeys: ROLE_KEYS.filter((key) =>
        roleOptions[key].some(({ code }) => roles.includes(code)),
      ),
      roles,
    },
    skills: item.skillTags.slice(0, MAX_PORTFOLIO_SKILLS),
    description: item.markdownContent,
    // 링크가 없으면 빈 입력칸 하나로 시작해요 (추가 화면과 같아요)
    links: item.links.length > 0 ? item.links.slice(0, MAX_LINKS) : [''],
  };
}

// 수정 화면에서 바뀐 게 있는지 (수정 완료 버튼, 나가기 확인 창에 써요)
export function isPortfolioFormChanged(initial: PortfolioForm, form: PortfolioForm) {
  return JSON.stringify(initial) !== JSON.stringify(form);
}

// 이미 올린 사진인지 (수정할 때 원래 있던 사진). 이런 사진은 다시 올리지 않아요
export function isUploadedPhoto(photo: string) {
  return /^https?:\/\//i.test(photo);
}

// 나가기 확인 창을 띄울지. 무언가 하나라도 입력했으면 true
// 참여 형태와 팀 인원, 펼치기만 한 큰 역할은 입력으로 치지 않아요
export function hasPortfolioInput(form: PortfolioForm) {
  return (
    form.photos.length > 0 ||
    form.title.trim() !== '' ||
    form.startDate !== null ||
    form.endDate !== null ||
    form.ongoing ||
    form.roleSelection.roles.length > 0 ||
    form.skills.length > 0 ||
    form.description.trim() !== '' ||
    form.links.some((link) => link.trim() !== '')
  );
}

// 시작일을 바꿔요. 종료일이 새 시작일보다 앞이면 종료일을 비워요
export function changeStartDate(form: PortfolioForm, startDate: string): PortfolioForm {
  const endDate = form.endDate !== null && form.endDate < startDate ? null : form.endDate;
  return { ...form, startDate, endDate };
}

// 종료일을 바꿔요. 시작일보다 앞인 날짜는 받지 않아요 (달력에서도 못 고르게 막아요)
export function changeEndDate(form: PortfolioForm, endDate: string): PortfolioForm {
  if (form.startDate !== null && endDate < form.startDate) return form;
  return { ...form, endDate };
}

// 진행 중 체크. 체크하면 종료일을 비워요
export function toggleOngoing(form: PortfolioForm): PortfolioForm {
  return form.ongoing ? { ...form, ongoing: false } : { ...form, ongoing: true, endDate: null };
}

// 팀 인원 -/+. 2~99명 안에서만 바뀌어요
export function changeTeamSize(teamSize: number, delta: number) {
  return Math.min(MAX_TEAM_SIZE, Math.max(MIN_TEAM_SIZE, teamSize + delta));
}

// 사진 더하기. 이미 고른 사진(같은 경로)은 다시 넣지 않고, 3장을 넘는 사진은 버려요
// 같은 사진이 두 번 들어가면 등록할 때 같은 사진을 두 번 올리게 돼요
export function addPhotos(photos: string[], picked: string[]) {
  return [...new Set([...photos, ...picked])].slice(0, MAX_PHOTOS);
}

// 링크 입력칸 더하기. 5칸이면 그대로 둬요
export function addLinkField(links: string[]) {
  return links.length >= MAX_LINKS ? links : [...links, ''];
}

// 링크 입력칸의 X. 칸이 하나뿐이면 지우지 않고 글자만 비워요 (입력칸 하나는 늘 보여요)
export function removeLinkField(links: string[], index: number) {
  if (links.length <= 1) return [''];
  return links.filter((_, linkIndex) => linkIndex !== index);
}

// 링크가 http(s) 주소인지 (서버도 같은 규칙으로 확인해요). 빈 칸은 검사하지 않아요
export function isValidLink(link: string) {
  const trimmed = link.trim();
  return trimmed === '' || /^https?:\/\/\S+$/i.test(trimmed);
}

// 등록 완료 버튼을 켤지
// 필수: 프로젝트명, 시작일, 종료일(진행 중이면 빼고), 세부 역할 1개 이상, 프로젝트 설명
// 링크는 선택이지만 적었다면 주소 모양이어야 해요
export function canSubmitPortfolio(form: PortfolioForm) {
  const hasPeriod =
    form.startDate !== null &&
    (form.ongoing || (form.endDate !== null && form.endDate >= form.startDate));
  return (
    form.title.trim() !== '' &&
    hasPeriod &&
    form.roleSelection.roles.length > 0 &&
    form.description.trim() !== '' &&
    form.links.every(isValidLink)
  );
}

// 카드에 보이는 짧은 설명. 설명의 줄바꿈과 겹친 띄어쓰기를 한 칸으로 줄이고, 길면 잘라서 '…'을 붙여요
// 서버는 글자 수를 UTF-16 기준으로 세서, 이모지가 반으로 잘리지 않게 한 글자씩 붙여 가며 세요
export function toCaption(description: string) {
  const text = description.replace(/\s+/g, ' ').trim();
  if (text.length <= MAX_CAPTION_LENGTH) return text;

  const limit = MAX_CAPTION_LENGTH - 1; // '…' 자리
  let caption = '';
  for (const char of text) {
    if (caption.length + char.length > limit) break;
    caption += char;
  }
  return `${caption.trimEnd()}…`;
}

// 등록 요청으로 바꿔요. imageUrls: 사진을 올리고 받은 주소 (고른 순서대로)
export function toCreatePortfolioItemRequest(
  form: PortfolioForm,
  imageUrls: string[],
): CreatePortfolioItemRequest {
  const description = form.description.trim();
  return {
    imageUrls,
    title: form.title.trim(),
    caption: toCaption(description),
    projectStartDate: form.startDate,
    projectEndDate: form.ongoing ? null : form.endDate,
    teamSize: form.participation === 'SOLO' ? 1 : form.teamSize,
    roles: form.roleSelection.roles,
    markdownContent: description,
    skillTagIds: form.skills.map(({ id }) => id),
    links: form.links.map((link) => link.trim()).filter((link) => link !== ''),
  };
}
