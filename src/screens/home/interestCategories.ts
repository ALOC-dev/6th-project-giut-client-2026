import {
  BuildingsIcon,
  DeviceMobileIcon,
  DotsThreeCircleIcon,
  FileTextIcon,
  FlaskIcon,
  GameControllerIcon,
  LightbulbIcon,
  MegaphoneIcon,
  MusicNotesIcon,
  PaintBrushIcon,
  PenNibIcon,
  RobotIcon,
  TagIcon,
  VideoCameraIcon,
} from 'phosphor-react-native';

import type { ProfileTag } from '@/api/profile';
import { CATEGORY_LABEL, CATEGORY_OPTIONS, type Category } from '@/screens/contests/contest';

const CATEGORY_ICON: Record<Category, typeof LightbulbIcon> = {
  PLANNING_IDEA: LightbulbIcon,
  ADVERTISING_MARKETING: MegaphoneIcon,
  AI_DATA: RobotIcon,
  PAPER_REPORT: FileTextIcon,
  VIDEO_UCC_PHOTO: VideoCameraIcon,
  DESIGN_CHARACTER_WEBTOON: PaintBrushIcon,
  WEB_MOBILE_IT: DeviceMobileIcon,
  GAME_SOFTWARE: GameControllerIcon,
  SCIENCE_ENGINEERING: FlaskIcon,
  LITERATURE_WRITING_SCENARIO: PenNibIcon,
  ARCHITECTURE_CONSTRUCTION_INTERIOR: BuildingsIcon,
  NAMING_SLOGAN: TagIcon,
  ENTERTAINMENT_ART_MUSIC: MusicNotesIcon,
  ETC: DotsThreeCircleIcon,
};

export type InterestCategory = {
  category: Category;
  label: string;
  Icon: typeof LightbulbIcon;
};

// 공모전 목록 필터와 같은 이름, 같은 순서로 보여줘요
export const INTEREST_CATEGORIES: InterestCategory[] = CATEGORY_OPTIONS.map((category) => ({
  category,
  label: CATEGORY_LABEL[category],
  Icon: CATEGORY_ICON[category],
}));

// 배너에 보여줄 관심 분야 선택지. 서버는 태그 ID로 주고받아요
export type InterestOption = {
  id: number;
  label: string;
  Icon: typeof LightbulbIcon;
};

// 서버 선택지에는 분야 코드가 없어서, 공모전 카테고리와 같은 이름으로 아이콘과 순서를 찾아요
// 모르는 이름이 오면 기타 아이콘을 붙여 맨 뒤에 둬요
export function toInterestOptions(options: ProfileTag[]): InterestOption[] {
  const orderOf = (label: string) => {
    const index = INTEREST_CATEGORIES.findIndex((item) => item.label === label);
    return index === -1 ? INTEREST_CATEGORIES.length : index;
  };
  return options
    .map((option) => ({
      id: option.id,
      label: option.name,
      Icon: INTEREST_CATEGORIES[orderOf(option.name)]?.Icon ?? DotsThreeCircleIcon,
    }))
    .sort((a, b) => orderOf(a.label) - orderOf(b.label));
}
