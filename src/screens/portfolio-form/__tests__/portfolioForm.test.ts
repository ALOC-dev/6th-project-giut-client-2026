import {
  addLinkField,
  addPhotos,
  canSubmitPortfolio,
  changeEndDate,
  changeStartDate,
  changeTeamSize,
  createEmptyPortfolioForm,
  hasPortfolioInput,
  isValidLink,
  MAX_CAPTION_LENGTH,
  MAX_LINKS,
  MAX_TEAM_SIZE,
  MIN_TEAM_SIZE,
  removeLinkField,
  toCaption,
  toCreatePortfolioItemRequest,
  toggleOngoing,
  type PortfolioForm,
} from '../portfolioForm';

// 등록할 수 있게 필수 항목을 모두 채운 폼
function filledForm(change: Partial<PortfolioForm> = {}): PortfolioForm {
  return {
    ...createEmptyPortfolioForm(),
    title: '기웃',
    startDate: '2026-03-01',
    endDate: '2026-06-30',
    roleSelection: { primaryKeys: ['dev'], roles: ['FRONTEND_DEVELOPER'] },
    description: '팀 매칭 앱을 만들었다.',
    ...change,
  };
}

describe('createEmptyPortfolioForm', () => {
  it('starts as a team of four with one empty link field', () => {
    expect(createEmptyPortfolioForm()).toMatchObject({
      participation: 'TEAM',
      teamSize: 4,
      links: [''],
    });
  });
});

describe('hasPortfolioInput', () => {
  it('is false for an untouched form', () => {
    expect(hasPortfolioInput(createEmptyPortfolioForm())).toBe(false);
  });

  it('does not count choices that have defaults or only open a section', () => {
    const form = {
      ...createEmptyPortfolioForm(),
      participation: 'SOLO' as const,
      teamSize: 6,
      roleSelection: { primaryKeys: ['dev' as const], roles: [] },
      title: '   ',
      links: ['  '],
    };
    expect(hasPortfolioInput(form)).toBe(false);
  });

  it.each<[string, Partial<PortfolioForm>]>([
    ['a photo', { photos: ['file:///a.jpg'] }],
    ['a title', { title: '기웃' }],
    ['a start date', { startDate: '2026-03-01' }],
    ['an end date', { endDate: '2026-06-30' }],
    ['ongoing', { ongoing: true }],
    ['a role', { roleSelection: { primaryKeys: ['dev'], roles: ['FRONTEND_DEVELOPER'] } }],
    ['a skill', { skills: [{ id: 1, type: 'SKILL', name: 'React' }] }],
    ['a description', { description: '설명' }],
    ['a link', { links: ['', 'https://github.com'] }],
  ])('is true after adding %s', (_, change) => {
    expect(hasPortfolioInput({ ...createEmptyPortfolioForm(), ...change })).toBe(true);
  });
});

describe('dates', () => {
  it('clears the end date when the new start date comes after it', () => {
    const form = changeStartDate(filledForm(), '2026-07-01');
    expect(form).toMatchObject({ startDate: '2026-07-01', endDate: null });
  });

  it('keeps the end date when it is on or after the new start date', () => {
    expect(changeStartDate(filledForm(), '2026-06-30').endDate).toBe('2026-06-30');
    expect(changeStartDate(filledForm(), '2026-01-01').endDate).toBe('2026-06-30');
  });

  it('ignores an end date before the start date', () => {
    const form = filledForm();
    expect(changeEndDate(form, '2026-02-28')).toBe(form);
    expect(changeEndDate(form, '2026-03-01').endDate).toBe('2026-03-01');
  });

  it('accepts any end date before a start date is chosen', () => {
    const form = filledForm({ startDate: null, endDate: null });
    expect(changeEndDate(form, '2020-01-01').endDate).toBe('2020-01-01');
  });

  it('clears the end date when ongoing is checked, and keeps it empty when unchecked', () => {
    const ongoing = toggleOngoing(filledForm());
    expect(ongoing).toMatchObject({ ongoing: true, endDate: null });
    expect(toggleOngoing(ongoing)).toMatchObject({ ongoing: false, endDate: null });
  });
});

describe('changeTeamSize', () => {
  it('moves by one', () => {
    expect(changeTeamSize(4, 1)).toBe(5);
    expect(changeTeamSize(4, -1)).toBe(3);
  });

  it('stays between two and ninety-nine', () => {
    expect(changeTeamSize(MIN_TEAM_SIZE, -1)).toBe(MIN_TEAM_SIZE);
    expect(changeTeamSize(MAX_TEAM_SIZE, 1)).toBe(MAX_TEAM_SIZE);
  });
});

describe('addPhotos', () => {
  it('keeps at most three photos in the picked order', () => {
    expect(addPhotos(['a'], ['b', 'c', 'd'])).toEqual(['a', 'b', 'c']);
  });

  it('does not add a photo that is already chosen', () => {
    expect(addPhotos(['a'], ['a', 'b', 'b'])).toEqual(['a', 'b']);
  });
});

describe('link fields', () => {
  it('adds an empty field up to five', () => {
    expect(addLinkField(['https://a.b'])).toEqual(['https://a.b', '']);
    const full = Array.from({ length: MAX_LINKS }, () => '');
    expect(addLinkField(full)).toBe(full);
  });

  it('removes the field, but only clears the last one', () => {
    expect(removeLinkField(['a', 'b', 'c'], 1)).toEqual(['a', 'c']);
    expect(removeLinkField(['https://a.b'], 0)).toEqual(['']);
  });
});

describe('isValidLink', () => {
  it.each([
    'https://github.com/giut',
    'http://giut.store',
    'HTTPS://GIUT.STORE',
    '  https://a.b  ',
    '',
  ])('accepts %p', (link) => {
    expect(isValidLink(link)).toBe(true);
  });

  it.each(['github.com/giut', 'ftp://giut.store', 'https://', 'https://a b'])(
    'rejects %p',
    (link) => {
      expect(isValidLink(link)).toBe(false);
    },
  );
});

describe('canSubmitPortfolio', () => {
  it('is true when every required field is filled', () => {
    expect(canSubmitPortfolio(filledForm())).toBe(true);
  });

  it('allows a missing end date while ongoing', () => {
    expect(canSubmitPortfolio(filledForm({ endDate: null, ongoing: true }))).toBe(true);
  });

  it.each<[string, Partial<PortfolioForm>]>([
    ['the title is blank', { title: '  ' }],
    ['there is no start date', { startDate: null }],
    ['there is no end date and it is not ongoing', { endDate: null }],
    ['the end date is before the start date', { endDate: '2026-02-01' }],
    ['no detailed role is chosen', { roleSelection: { primaryKeys: ['dev'], roles: [] } }],
    ['the description is blank', { description: '\n ' }],
    ['a link is not an address', { links: ['https://github.com', 'github.com'] }],
  ])('is false when %s', (_, change) => {
    expect(canSubmitPortfolio(filledForm(change))).toBe(false);
  });
});

describe('toCaption', () => {
  it('joins lines and spaces into one line', () => {
    expect(toCaption('  - 문제\n\n- 결과   좋음 ')).toBe('- 문제 - 결과 좋음');
  });

  it('keeps a description that fits', () => {
    const text = '가'.repeat(MAX_CAPTION_LENGTH);
    expect(toCaption(text)).toBe(text);
  });

  it('cuts a long description and marks it', () => {
    const caption = toCaption('가'.repeat(MAX_CAPTION_LENGTH + 1));
    expect(caption).toBe(`${'가'.repeat(MAX_CAPTION_LENGTH - 1)}…`);
    expect(caption.length).toBe(MAX_CAPTION_LENGTH);
  });

  it('does not split an emoji in half and stays within the server limit', () => {
    // 이모지는 UTF-16으로 2칸이라, 198칸 다음에 이모지가 오면 넣지 않아요
    const caption = toCaption(`${'가'.repeat(MAX_CAPTION_LENGTH - 2)}😀😀`);
    expect(caption).toBe(`${'가'.repeat(MAX_CAPTION_LENGTH - 2)}…`);
    expect(caption.length).toBeLessThanOrEqual(MAX_CAPTION_LENGTH);
  });
});

describe('toCreatePortfolioItemRequest', () => {
  it('turns the form into a create request', () => {
    const form = filledForm({
      title: '  기웃  ',
      teamSize: 5,
      roleSelection: {
        primaryKeys: ['dev', 'design'],
        roles: ['FRONTEND_DEVELOPER', 'UX_DESIGNER'],
      },
      skills: [
        { id: 3, type: 'SKILL', name: 'React Native' },
        { id: 8, type: 'SKILL', name: 'TypeScript' },
      ],
      description: '  팀 매칭 앱\n을 만들었다.  ',
      links: [' https://github.com/giut ', '', '  '],
    });

    expect(toCreatePortfolioItemRequest(form, ['https://cdn.giut.store/portfolio/a.jpg'])).toEqual({
      imageUrls: ['https://cdn.giut.store/portfolio/a.jpg'],
      title: '기웃',
      caption: '팀 매칭 앱 을 만들었다.',
      projectStartDate: '2026-03-01',
      projectEndDate: '2026-06-30',
      teamSize: 5,
      roles: ['FRONTEND_DEVELOPER', 'UX_DESIGNER'],
      markdownContent: '팀 매칭 앱\n을 만들었다.',
      skillTagIds: [3, 8],
      links: ['https://github.com/giut'],
    });
  });

  it('sends a team of one when working alone', () => {
    const request = toCreatePortfolioItemRequest(
      filledForm({ participation: 'SOLO', teamSize: 6 }),
      [],
    );
    expect(request.teamSize).toBe(1);
  });

  it('sends no end date while ongoing', () => {
    // 진행 중을 켠 뒤에 남아 있는 종료일이 있어도 보내지 않아요
    const request = toCreatePortfolioItemRequest(filledForm({ ongoing: true }), []);
    expect(request.projectEndDate).toBeNull();
  });
});
