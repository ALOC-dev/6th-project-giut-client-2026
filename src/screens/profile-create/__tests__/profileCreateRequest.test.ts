import { toCreateProfileRequest, type ProfileCreateForm } from '../profileCreateRequest';

const form: ProfileCreateForm = {
  name: ' 김기웃 ',
  department: { code: 'COMPUTER_SCIENCE', name: '컴퓨터과학부' },
  grade: 6,
  roleSelection: { primaryKeys: ['dev'], roles: ['BACKEND_DEVELOPER'] },
  skills: [{ id: 3, type: 'SKILL', name: 'React' }],
  bio: ' 안녕하세요 ',
  activityStatus: 'OPEN_TO_OFFERS',
};

describe('toCreateProfileRequest', () => {
  it('turns the entered values into the create request', () => {
    expect(toCreateProfileRequest(form, null)).toEqual({
      nickname: '김기웃',
      department: 'COMPUTER_SCIENCE',
      grade: 6,
      activityStatus: 'OPEN_TO_OFFERS',
      primaryRoles: ['DEVELOPMENT'],
      roles: ['BACKEND_DEVELOPER'],
      skillTagIds: [3],
      bio: '안녕하세요',
      profileImageUrl: null,
      searchable: true,
      interestTagIds: [],
    });
  });

  it('sends an empty bio and no skills when those steps were skipped', () => {
    const request = toCreateProfileRequest({ ...form, skills: [], bio: '' }, null);

    expect(request.skillTagIds).toEqual([]);
    expect(request.bio).toBe('');
  });

  it('sends the uploaded photo address', () => {
    const uploaded = 'https://cdn.giut.store/profiles/new.jpg';

    expect(toCreateProfileRequest(form, uploaded).profileImageUrl).toBe(uploaded);
  });
});
