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
