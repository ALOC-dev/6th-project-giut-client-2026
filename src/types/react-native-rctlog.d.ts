declare module 'react-native/Libraries/Utilities/RCTLog' {
  const RCTLog: {
    setWarningHandler(handler: ((...args: unknown[]) => void) | null): void;
  };
  export default RCTLog;
}
