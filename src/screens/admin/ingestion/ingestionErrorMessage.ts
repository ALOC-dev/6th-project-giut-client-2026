// 수집 실패 오류 문구를 한국어로 바꿔요
// 서버는 항목 검사에 걸리면 'applicationEndAt: must not be null, targetParticipants: must not be null'처럼
// 영어 항목 이름과 영어 문구를 쉼표로 이어서 줘요. 아는 항목과 문구만 바꾸고, 모르는 건 그대로 둬요

const FIELD_LABEL: Record<string, string> = {
  title: '제목',
  category: '분야',
  hostOrganization: '주최 기관',
  targetParticipants: '참가 대상',
  summary: '요약',
  applicationStartAt: '접수 시작 일시',
  applicationEndAt: '마감 일시',
  publicationStatus: '게시 상태',
  activityType: '활동 유형',
  participationType: '참가 형태',
  prizeInfo: '시상 내역',
  totalPrizeAmount: '총 상금',
  urls: '링크',
};

const URL_FIELD_LABEL: Record<string, string> = {
  url: '주소',
  type: '종류',
  primary: '대표 여부',
};

// 아는 항목 이름 (urls[0].url 같은 링크 안 항목 포함)
const KNOWN_FIELD = `(?:${Object.keys(FIELD_LABEL).join('|')}|urls\\[\\d+\\]\\.\\w+)`;
// '항목: 문구' 한 덩어리. 쉼표 뒤에 아는 항목 이름과 ':'가 올 때만 나눠요
// (주소의 'https:'나 문장 속 'expected:' 같은 데서 잘리지 않게요)
const PART_SPLIT = new RegExp(`,\\s*(?=${KNOWN_FIELD}\\s*:)`);
const FIELD_PART = new RegExp(`^(${KNOWN_FIELD})\\s*:\\s*(.+)$`);
const URL_ITEM_FIELD = /^urls\[(\d+)\]\.(\w+)$/;

// 받침이 있으면 앞의 것, 없으면 뒤의 것 ('이'/'가', '은'/'는')
function particle(word: string, [withFinal, withoutFinal]: [string, string]) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return withFinal;
  return code % 28 === 0 ? withoutFinal : withFinal;
}

// subject: '~이/가 비어 있어요', topic: '~은/는 최대 200자까지예요'
type Predicate = { text: string; kind: 'subject' | 'topic' };

function toFieldLabel(field: string): string | null {
  const urlItem = URL_ITEM_FIELD.exec(field);
  if (urlItem) {
    const sub = URL_FIELD_LABEL[urlItem[2]];
    return sub ? `${Number(urlItem[1]) + 1}번째 링크 ${sub}` : null;
  }
  return FIELD_LABEL[field] ?? null;
}

// 영어 검사 문구 → '비어 있어요' 같은 서술. 모르는 문구면 null
function toPredicate(message: string, field: string): Predicate | null {
  const text = message.trim().replace(/\.$/, '');
  const subject = (value: string): Predicate => ({ text: value, kind: 'subject' });
  const topic = (value: string): Predicate => ({ text: value, kind: 'topic' });
  if (/^must not be (null|blank|empty)$/i.test(text)) return subject('비어 있어요');

  const size = /^size must be between (\d+) and (\d+)$/i.exec(text);
  if (size) {
    const unit = field === 'urls' ? '개' : '자';
    return topic(
      size[1] === '0'
        ? `최대 ${size[2]}${unit}까지예요`
        : `${size[1]}~${size[2]}${unit} 사이여야 해요`,
    );
  }

  const min = /^must be greater than or equal to (-?\d+)$/i.exec(text);
  if (min) return topic(`${min[1]} 이상이어야 해요`);
  const max = /^must be less than or equal to (-?\d+)$/i.exec(text);
  if (max) return topic(`${max[1]} 이하여야 해요`);
  if (/^must be (a valid URL|a well-formed)/i.test(text)) return subject('올바른 형식이 아니에요');
  return null;
}

function translatePart(part: string): string {
  // 아는 항목으로 시작하지 않으면 원문을 그대로 둬요
  const match = FIELD_PART.exec(part.trim());
  if (!match) return part;
  const [, field, message] = match;
  const label = toFieldLabel(field);
  const predicate = toPredicate(message, field);
  if (label && predicate) {
    const josa = particle(label, predicate.kind === 'subject' ? ['이', '가'] : ['은', '는']);
    return `${label}${josa} ${predicate.text}.`;
  }
  // 문구를 모르면 항목 이름만 바꾸고 문구는 그대로 둬요
  return label ? `${label}: ${message.trim()}` : part;
}

export function toKoreanIngestionError(message: string): string {
  return message.split(PART_SPLIT).map(translatePart).filter(Boolean).join('\n');
}
