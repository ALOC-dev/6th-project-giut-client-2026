import type { PublicProfileSummary } from '@/api/profile';

import { EMPTY_HUB_FILTER, countHubFilters, matchesHubQuery, toHubQuery, toPerson } from '../types';

const profile: PublicProfileSummary = {
  userId: 7,
  nickname: '김민재',
  universityVerified: true,
  profileImageUrl: null,
  activityStatus: 'OPEN_TO_OFFERS',
  activityStatusName: '제안 받는 중',
  primaryRoles: [
    { code: 'DESIGN', name: '디자인' },
    { code: 'DEVELOPMENT', name: '개발' },
  ],
  departmentName: '컴퓨터과학부',
  grade: 5,
  bio: 'AI 서비스를 만들고 싶어요.',
  skills: [{ id: 1, type: 'SKILL', name: 'Figma' }],
};

describe('giuthub model', () => {
  it('maps a public profile to a hub person', () => {
    expect(toPerson(profile)).toEqual({
      id: '7',
      name: '김민재',
      dept: '컴퓨터과학부',
      bio: 'AI 서비스를 만들고 싶어요.',
      tags: ['Figma'],
      role: '디자인',
      positions: [],
      grade: '5학년+',
      status: '제안 받는 중',
    });
  });

  it('falls back when optional profile values are missing', () => {
    expect(
      toPerson({ ...profile, primaryRoles: null, bio: null, skills: null, grade: 6 }),
    ).toMatchObject({ role: '기획', bio: '', tags: [], grade: '졸업생' });
    expect(toPerson({ ...profile, activityStatus: 'RESTING', grade: 9 })).toMatchObject({
      status: null,
      grade: null,
    });
  });

  it('converts the filter to server query params', () => {
    expect(
      toHubQuery({
        role: '마케팅',
        status: '팀 찾는 중',
        grades: ['1학년', '졸업생'],
        depts: ['경영학부'],
        query: '무시',
      }),
    ).toEqual({
      primaryRole: 'MARKETING',
      activityStatus: 'LOOKING_FOR_TEAM',
      grades: [1, 6],
      departments: ['경영학부'],
    });
    expect(toHubQuery(EMPTY_HUB_FILTER)).toEqual({
      primaryRole: undefined,
      activityStatus: undefined,
      grades: [],
      departments: [],
    });
  });

  it('counts selected filters without the search query', () => {
    expect(
      countHubFilters({
        role: '개발',
        status: null,
        grades: ['3학년', '4학년'],
        depts: ['경영학부'],
        query: '검색',
      }),
    ).toBe(4);
  });

  it('matches the search query against name, department, bio and tags', () => {
    const person = toPerson(profile);
    expect(matchesHubQuery(person, '  ')).toBe(true);
    expect(matchesHubQuery(person, 'figma')).toBe(true);
    expect(matchesHubQuery(person, '컴퓨터')).toBe(true);
    expect(matchesHubQuery(person, '마케팅')).toBe(false);
  });
});
