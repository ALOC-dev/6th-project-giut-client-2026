import React, { createContext, useContext } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { GiutMark } from '@/components/brand/GiutMark';
import { color } from '@/theme';
import {
  BellIcon,
  BookmarkIcon,
  ChevronIcon,
  EyeIcon,
  PlusIcon,
  SearchIcon,
  TeamIcon,
} from './index';

/** 휴대폰 속처럼 줄여 그릴 때 아이콘 크기 배율. 벡터라 줄여도 선명하다 */
export const IconScale = createContext(1);

/** 기웃 마크 — 좌우 대칭 (viewBox 8 0 176 138) */
export const LOGO_HEAD_L = { cx: 58, cy: 28, r: 16 };
export const LOGO_HEAD_R = { cx: 134, cy: 28, r: 16 };
export const LOGO_ARM_L = 'M24 120V99C24 79 37 65 57 65C69 65 79 71 88 81';
export const LOGO_ARM_R = 'M168 120V99C168 79 155 65 135 65C123 65 113 71 104 81';
export const LOGO_SHAKE = 'M88 81L96 90L104 81';
const LOGO_FULL =
  'M24 120V99C24 79 37 65 57 65C69 65 79 71 88 81L96 90L104 81C113 71 123 65 135 65C155 65 168 79 168 99V120';

export const LogoMark = ({
  width = 28,
  height = 22,
  color: markColor = color.brand,
}: {
  width?: number;
  height?: number;
  color?: string;
}) => {
  const k = useContext(IconScale);
  return (
    <Svg width={width * k} height={height * k} viewBox="8 0 176 138" fill="none">
      <Circle {...LOGO_HEAD_L} fill={markColor} />
      <Circle {...LOGO_HEAD_R} fill={markColor} />
      <Path
        d={LOGO_FULL}
        stroke={markColor}
        strokeWidth={20}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

export const HubMark = ({
  width,
  height,
  color,
}: {
  width: number;
  height: number;
  color: string;
}) => {
  const k = useContext(IconScale);
  return <GiutMark width={width * k} height={height * k} color={color} accessible={false} />;
};

const HOME_D = 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z';

/* 떠 있는 하단 탭의 아이콘 */
export const NavHome = ({ color, on }: { color: string; on: boolean }) => {
  const k = useContext(IconScale);
  return (
    <Svg
      width={25 * k}
      height={25 * k}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={on ? 2.4 : 2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={HOME_D} />
    </Svg>
  );
};
export const NavTeam = ({ color }: { color: string }) => {
  const k = useContext(IconScale);
  return (
    <Svg
      width={28 * k}
      height={28 * k}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.3}
    >
      <Circle cx={12} cy={7.6} r={4} />
      <Circle cx={7.4} cy={15.6} r={4} />
      <Circle cx={16.6} cy={15.6} r={4} />
    </Svg>
  );
};
export const NavHub = ({ color }: { color: string }) => (
  <HubMark width={29} height={22} color={color} />
);
export const NavChat = ({ color }: { color: string }) => {
  const k = useContext(IconScale);
  return (
    <Svg
      width={25 * k}
      height={25 * k}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M5 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.5L5 19.5z" />
      <Path d="M9 8.6h7M9 12h4.5" />
    </Svg>
  );
};
export const NavMy = ({ color }: { color: string }) => {
  const k = useContext(IconScale);
  return (
    <Svg
      width={25 * k}
      height={25 * k}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Circle cx={12} cy={7.8} r={4.2} />
      <Path d="M4.2 20.6a7.8 7.8 0 0 1 15.6 0" />
    </Svg>
  );
};

export const Bell = ({
  size = 22,
  color: iconColor = color.ink,
  stroke = 1.9,
}: {
  size?: number;
  color?: string;
  stroke?: number;
}) => {
  const k = useContext(IconScale);
  return <BellIcon size={size * k} color={iconColor} strokeWidth={stroke} />;
};
export const Search = ({
  size = 21,
  color: iconColor = color.ink,
}: {
  size?: number;
  color?: string;
}) => {
  const k = useContext(IconScale);
  return <SearchIcon size={size * k} color={iconColor} />;
};

/** 분야 아이콘 — 홈 '분야별로 둘러보기' */
export const CATS: { label: string; d: string[] }[] = [
  {
    label: '공모전',
    d: [
      'M8 4h8v5a4 4 0 0 1-8 0z',
      'M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4',
      'M12 13v4M8.5 20h7M10 17h4',
    ],
  },
  { label: '경진대회', d: ['M9 20V9h6v11', 'M3 20v-7h6M15 20v-5h6v5', 'M2 20h20'] },
  { label: '해커톤', d: ['M3 5h18v14H3z', 'M9.5 10l-2 2 2 2M14.5 10l2 2-2 2'] },
  {
    label: '서포터즈',
    d: ['M3 10v4h4l6 4V6L7 10z', 'M16.5 9a4 4 0 0 1 0 6', 'M19 6.5a7.5 7.5 0 0 1 0 11'],
  },
  {
    label: '봉사활동',
    d: ['M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z'],
  },
  {
    label: '창업',
    d: [
      'M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
      'M9.5 18.5h5',
      'M10.5 21h3',
    ],
  },
  { label: '교육', d: ['M2 9l10-5 10 5-10 5z', 'M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5', 'M22 9v5'] },
  {
    label: '해외 탐방',
    d: [
      'M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z',
    ],
  },
  { label: '행사', d: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v4M16 3v4'] },
  {
    label: '기타',
    d: [
      'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
      'M7.4 12a.6.6 0 1 0 1.2 0a.6.6 0 1 0-1.2 0M11.4 12a.6.6 0 1 0 1.2 0a.6.6 0 1 0-1.2 0',
      'M15.4 12a.6.6 0 1 0 1.2 0a.6.6 0 1 0-1.2 0',
    ],
  },
];
export const CatIcon = ({ d }: { d: string[] }) => {
  const k = useContext(IconScale);
  return (
    <Svg
      width={28 * k}
      height={28 * k}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color.ink}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {d.map((x) => (
        <Path key={x} d={x} />
      ))}
    </Svg>
  );
};

export const TeamFill = ({
  size = 14,
  color: iconColor = color.textBody,
}: {
  size?: number;
  color?: string;
}) => {
  const k = useContext(IconScale);
  return (
    <Svg width={size * k} height={size * k} viewBox="0 0 24 24" fill={iconColor}>
      <Circle cx={9} cy={8} r={3.5} />
      <Path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6z" />
      <Circle cx={17} cy={9} r={2.8} />
      <Path d="M17 13.5c2.6 0 4.5 2 4.5 5.5H17.5" />
    </Svg>
  );
};
export const Team13 = () => {
  const k = useContext(IconScale);
  return <TeamIcon size={13 * k} color={color.ink} />;
};
export const Eye = ({
  size = 14,
  color: iconColor = color.textFaint,
  stroke = 2,
}: {
  size?: number;
  color?: string;
  stroke?: number;
}) => {
  const k = useContext(IconScale);
  return <EyeIcon size={size * k} color={iconColor} strokeWidth={stroke} />;
};
export const Bookmark = ({
  color: iconColor = color.textFaint,
  stroke = 1.9,
}: {
  color?: string;
  stroke?: number;
}) => {
  const k = useContext(IconScale);
  return <BookmarkIcon size={20 * k} color={iconColor} strokeWidth={stroke} />;
};
export const ChevronDown = ({
  size = 12,
  color: iconColor = color.ink,
}: {
  size?: number;
  color?: string;
}) => {
  const k = useContext(IconScale);
  return <ChevronIcon size={size * k} color={iconColor} />;
};
export const FilterIcon = ({
  size = 15,
  color: iconColor = color.ink,
}: {
  size?: number;
  color?: string;
}) => {
  const k = useContext(IconScale);
  return (
    <Svg
      width={size * k}
      height={size * k}
      viewBox="0 0 24 24"
      fill="none"
      stroke={iconColor}
      strokeWidth={2}
      strokeLinecap="round"
    >
      <Path d="M3 7h18M3 17h18" opacity={0.35} />
      <Path d="M3 7h11" />
      <Circle cx={16} cy={7} r={2.2} />
      <Path d="M3 17h5" />
      <Circle cx={10} cy={17} r={2.2} />
    </Svg>
  );
};
export const FilterSmall = ({ color: iconColor = color.ink }: { color?: string }) => {
  const k = useContext(IconScale);
  return (
    <Svg
      width={14 * k}
      height={14 * k}
      viewBox="0 0 24 24"
      fill="none"
      stroke={iconColor}
      strokeWidth={2}
      strokeLinecap="round"
    >
      <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <Circle cx={16} cy={7} r={2} />
      <Circle cx={10} cy={17} r={2} />
    </Svg>
  );
};
export const Plus = () => {
  const k = useContext(IconScale);
  return <PlusIcon size={18 * k} color={color.surface} strokeWidth={2.6} />;
};
export const PersonLine = ({ color }: { color: string }) => {
  const k = useContext(IconScale);
  return (
    <Svg width={46 * k} height={46 * k} viewBox="0 0 48 48" fill="none">
      <Circle cx={24} cy={16} r={9} stroke={color} strokeWidth={3} />
      <Path
        d="M8 42c0-8.8 7.2-15 16-15s16 6.2 16 15"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </Svg>
  );
};
/** 배너 배경의 기웃허브 마크 (얇은 버전) */
export const BannerMark = () => {
  const k = useContext(IconScale);
  return (
    <Svg width={190 * k} height={152 * k} viewBox="0 0 40 32" fill="none">
      <Circle cx={10} cy={7.5} r={4.6} fill={color.roleMkt} />
      <Circle cx={30} cy={7.5} r={4.6} fill={color.roleMkt} />
      <Path
        d="M5.5 29 L9 18.5M34.5 29 L31 18.5M9.5 17.5 Q13 15.5 19.4 21.8M30.5 17.5 Q27 15.5 20.6 21.8"
        stroke={color.roleMkt}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </Svg>
  );
};
export const Cursor = () => {
  const k = useContext(IconScale);
  return (
    <Svg width={22 * k} height={27 * k} viewBox="0 0 25 30" fill="none">
      <Path
        d="M2.5 2.2V22.1L7.7 17.7L12 26.9L16 25L11.7 16L18.8 15.1L2.5 2.2Z"
        fill={color.onboardingPhoneFrame}
        stroke={color.surface}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
    </Svg>
  );
};
export const CloseX = () => {
  const k = useContext(IconScale);
  return (
    <Svg
      width={16 * k}
      height={16 * k}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color.textBody}
      strokeWidth={2.4}
      strokeLinecap="round"
    >
      <Path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  );
};

/** 카카오 로그인 (공식 이미지 kakao-login-kr-large.svg 그대로) */
export const KakaoLoginArt = () => {
  const k = useContext(IconScale);
  return (
    <Svg width={336 * k} height={46 * k} viewBox="0 0 336 46" fill="none">
      <Rect width={336} height={46} rx={12} fill={color.authKakao} />
      <Path
        d="M124.001 16.5225C120.422 16.5225 117.522 19.0037 117.522 22.0641C117.522 24.0312 118.722 25.7596 120.529 26.7423L119.918 29.2113C119.895 29.285 119.913 29.364 119.962 29.4184C119.998 29.457 120.046 29.478 120.093 29.478C120.134 29.478 120.174 29.464 120.208 29.4341L122.834 27.5144C123.212 27.5723 123.601 27.6039 123.999 27.6039C127.577 27.6039 130.478 25.1226 130.478 22.0623C130.478 19.002 127.578 16.5225 124.001 16.5225Z"
        fill={color.authKakaoForeground}
      />
      <Path
        d="M145.087 17.9531C145.072 21.8203 143.886 25.2627 139.096 27.6211L138.334 26.5811C140.707 25.4165 142.121 24.0029 142.904 22.333L138.612 22.7432L138.407 21.542L143.329 21.2051C143.527 20.5386 143.644 19.8281 143.695 19.0811H139.096V17.9531H145.087ZM148.485 16.6201V21.8643H150.521V23.0068H148.485V29.7305H147.094V16.6201H148.485ZM158.051 17.9531C158.036 21.8203 156.85 25.2627 152.06 27.6211L151.298 26.5811C153.671 25.4165 155.084 24.0029 155.868 22.333L151.576 22.7432L151.371 21.542L156.293 21.2051C156.491 20.5386 156.608 19.8281 156.659 19.0811H152.06V17.9531H158.051ZM161.449 16.6201V21.8643H163.485V23.0068H161.449V29.7305H160.058V16.6201H161.449ZM170.165 17.4111C172.978 17.4258 175.014 18.8027 175.014 20.8975C175.014 22.8677 173.307 24.1641 170.854 24.3691V26.9473H176.2V28.1045H164.188V26.9473H169.477V24.3691C167.038 24.1641 165.331 22.8677 165.331 20.8975C165.331 18.8027 167.367 17.4258 170.165 17.4111ZM170.165 18.5537C168.144 18.5391 166.679 19.4766 166.679 20.8975C166.679 22.377 168.144 23.2852 170.165 23.2998C172.201 23.2852 173.666 22.377 173.666 20.8975C173.666 19.4766 172.201 18.5391 170.165 18.5537ZM192.826 27.0059V28.1777H180.814V27.0059H186.103V24.7061H182.279V20.5312H189.984V18.6855H182.25V17.543H191.361V21.6445H183.656V23.5635H191.669V24.7061H187.479V27.0059H192.826ZM204.179 17.9531V19.3594C204.179 21.0586 204.179 22.9043 203.695 25.7021L202.274 25.5703C202.802 22.9482 202.802 21.0146 202.802 19.3594V19.0957H195.067V17.9531H204.179ZM205.746 26.7275V27.8848H193.778V26.7275H205.746ZM217.626 16.6348V26.1709H216.234V16.6348H217.626ZM218.021 28.3389V29.4668H209.042V25.2041H210.448V28.3389H218.021ZM210.507 17.5137C212.484 17.5137 213.993 18.8613 213.993 20.7656C213.993 22.6992 212.484 24.0322 210.507 24.0322C208.529 24.0322 207.006 22.6992 207.006 20.7656C207.006 18.8613 208.529 17.5137 210.507 17.5137ZM210.507 18.7295C209.276 18.7295 208.368 19.5645 208.368 20.7656C208.368 21.9961 209.276 22.8164 210.507 22.8164C211.708 22.8164 212.631 21.9961 212.631 20.7656C212.631 19.5645 211.708 18.7295 210.507 18.7295Z"
        fill={color.authKakaoForeground}
        fillOpacity={0.85}
      />
    </Svg>
  );
};
