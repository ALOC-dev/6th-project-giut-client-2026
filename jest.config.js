// 날짜 변환 테스트가 실행 환경 시간대에 따라 달라지지 않도록 사용자 기준(KST)으로 고정해요
process.env.TZ = 'Asia/Seoul';

module.exports = {
  preset: 'jest-expo',
  resolver: 'react-native-reanimated/jest/resolver',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/dist/'],
};
