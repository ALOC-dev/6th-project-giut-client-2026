import type { Profile } from '@/api/profile';

import { toUpdateProfileRequest, type ProfileForm } from '../profileRequest';

const original: Profile = {
  userId: 12,
  nickname: '김민재',
  departmentName: '컴퓨터과학부',
  grade: 3,
  primaryRoles: [{ code: 'DEVELOPMENT', name: '개발' }],
  activityStatus: 'LOOKING_FOR_TEAM',
  profileImageUrl: 'https://example.com/me.png',
  bio: '원래 자기소개',
  searchable: true,
  roles: [{ code: 'FRONTEND_DEVELOPER', name: '프론트엔드 개발자' }],
  tags: [
    { id: 1, type: 'SKILL', name: 'Python' },
    { id: 41, type: 'INTEREST', name: '관심 분야' },
  ],
  portfolioItems: [],
  activityHistories: [
    {
      id: 1,
      category: 'AWARD',
      categoryName: '수상',
      title: '데이터 공모전 우수상',
      organization: '서울특별시',
      startMonth: '2025-03',
      endMonth: '2025-06',
    },
  ],
};

const form: ProfileForm = {
  grade: 4,
  activityStatus: 'RESTING',
  roleSelection: { primaryKeys: ['design'], roles: ['UI_UX_DESIGNER'] },
  skills: [{ id: 3, type: 'SKILL', name: 'React' }],
  bio: ' 바꾼 자기소개 ',
};

describe('toUpdateProfileRequest', () => {
  it('uses the edited values from the form', () => {
    const request = toUpdateProfileRequest(original, form, original.profileImageUrl);

    expect(request.grade).toBe(4);
    expect(request.activityStatus).toBe('RESTING');
    expect(request.primaryRoles).toEqual(['DESIGN']);
    expect(request.roles).toEqual(['UI_UX_DESIGNER']);
    expect(request.skillTagIds).toEqual([3]);
    expect(request.bio).toBe('바꾼 자기소개');
  });

  it('sends 5학년+ and 졸업 as they are', () => {
    expect(toUpdateProfileRequest(original, { ...form, grade: 5 }, null).grade).toBe(5);
    expect(toUpdateProfileRequest(original, { ...form, grade: 6 }, null).grade).toBe(6);
  });

  it('keeps values that the screen does not edit', () => {
    const request = toUpdateProfileRequest(original, form, original.profileImageUrl);

    expect(request.interestTagIds).toEqual([41]);
    expect(request.searchable).toBe(true);
  });

  it('sends the photo address it is given', () => {
    const uploaded = 'https://cdn.giut.store/profiles/new.jpg';

    expect(toUpdateProfileRequest(original, form, original.profileImageUrl).profileImageUrl).toBe(
      'https://example.com/me.png',
    );
    expect(toUpdateProfileRequest(original, form, uploaded).profileImageUrl).toBe(uploaded);
    expect(toUpdateProfileRequest(original, form, null).profileImageUrl).toBeNull();
  });

  it('sends only the fields that the update API accepts', () => {
    const request = toUpdateProfileRequest(original, form, original.profileImageUrl);

    expect(Object.keys(request).sort()).toEqual(
      [
        'activityStatus',
        'bio',
        'grade',
        'interestTagIds',
        'primaryRoles',
        'profileImageUrl',
        'roles',
        'searchable',
        'skillTagIds',
      ].sort(),
    );
  });
});
