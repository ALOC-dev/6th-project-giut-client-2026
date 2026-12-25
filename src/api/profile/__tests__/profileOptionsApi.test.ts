import { apiClient } from '../../client';
import {
  createSkillTag,
  getDepartments,
  getProfileRoles,
  getSkillTags,
} from '../profileOptionsApi';
import type {
  CreateSkillTagResponse,
  DepartmentList,
  ProfileRoleList,
  ProfileTagList,
  ProfileTagOption,
} from '../types';

jest.mock('../../client', () => ({
  apiClient: { get: jest.fn(), post: jest.fn() },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPost = apiClient.post as jest.Mock;

const react: ProfileTagOption = {
  id: 3,
  type: 'SKILL',
  name: 'React',
  relatedRoles: [{ code: 'FRONTEND_DEVELOPER', name: '프론트엔드 개발자' }],
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getProfileRoles', () => {
  it('requests the detail roles of one primary role', async () => {
    const roleList: ProfileRoleList = {
      primaryRole: 'DEVELOPMENT',
      primaryRoleName: '개발',
      roles: [{ code: 'BACKEND_DEVELOPER', name: '백엔드 개발자' }],
    };
    mockedGet.mockResolvedValue({ data: roleList });

    await expect(getProfileRoles('DEVELOPMENT')).resolves.toEqual(roleList);
    expect(mockedGet).toHaveBeenCalledWith('/api/profile/roles', {
      params: { primaryRole: 'DEVELOPMENT' },
    });
  });
});

describe('getSkillTags', () => {
  it('requests skill tags and returns only the tag list', async () => {
    const tagList: ProfileTagList = { type: 'SKILL', tags: [react] };
    mockedGet.mockResolvedValue({ data: tagList });

    await expect(getSkillTags()).resolves.toEqual([react]);
    expect(mockedGet).toHaveBeenCalledWith('/api/profile/tags', { params: { type: 'SKILL' } });
  });

  it('passes request errors through', async () => {
    const error = new Error('network');
    mockedGet.mockRejectedValue(error);

    await expect(getSkillTags()).rejects.toBe(error);
  });
});

describe('createSkillTag', () => {
  it('sends the request body and returns the response as is', async () => {
    const response: CreateSkillTagResponse = { created: false, skill: react };
    mockedPost.mockResolvedValue({ data: response });
    const request = { name: 'React', relatedRoleCodes: [] };

    await expect(createSkillTag(request)).resolves.toEqual(response);
    expect(mockedPost).toHaveBeenCalledWith('/api/profile/tags/skills', request);
  });
});

describe('getDepartments', () => {
  it('requests all departments and returns only the college list', async () => {
    const departmentList: DepartmentList = {
      colleges: [
        {
          code: 'ARTIFICIAL_INTELLIGENCE',
          name: '인공지능융합대학',
          departments: [{ code: 'COMPUTER_SCIENCE', name: '컴퓨터과학부' }],
        },
      ],
    };
    mockedGet.mockResolvedValue({ data: departmentList });

    await expect(getDepartments()).resolves.toEqual(departmentList.colleges);
    expect(mockedGet).toHaveBeenCalledWith('/api/departments');
  });
});
