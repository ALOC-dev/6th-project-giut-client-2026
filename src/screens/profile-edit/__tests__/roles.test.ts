import { toRoleOptions } from '../roles';

describe('toRoleOptions', () => {
  it('maps server primary role codes to screen role keys', () => {
    const backend = { code: 'BACKEND_DEVELOPER', name: '백엔드 개발자' };
    const uiux = { code: 'UI_UX_DESIGNER', name: 'UI/UX 디자이너' };
    const service = { code: 'SERVICE_PLANNER', name: '서비스 기획' };
    const content = { code: 'CONTENT_MARKETER', name: '콘텐츠 마케터' };

    expect(
      toRoleOptions({
        DEVELOPMENT: [backend],
        DESIGN: [uiux],
        PLANNING: [service],
        MARKETING: [content],
      }),
    ).toEqual({ dev: [backend], design: [uiux], plan: [service], mkt: [content] });
  });
});
