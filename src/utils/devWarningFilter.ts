import RCTLog from 'react-native/Libraries/Utilities/RCTLog';

const IGNORED_DEV_WARNINGS = ['cannot calculate shadow efficiently'];

export function isIgnoredDevWarning(message: unknown) {
  return typeof message === 'string' && IGNORED_DEV_WARNINGS.some((text) => message.includes(text));
}

let installed = false;

export function installDevWarningFilter() {
  if (installed) return;
  installed = true;

  const warn = console.warn;
  console.warn = (...args: unknown[]) => {
    if (isIgnoredDevWarning(args[0])) return;
    warn(...args);
  };

  RCTLog.setWarningHandler((...args: unknown[]) => {
    if (isIgnoredDevWarning(args[0])) return;
    console.warn(...args);
  });
}
