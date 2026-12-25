type RCTLogModule = typeof import('react-native/Libraries/Utilities/RCTLog');

const IGNORED_DEV_WARNINGS = ['cannot calculate shadow efficiently'];

export function isIgnoredDevWarning(message: unknown) {
  return typeof message === 'string' && IGNORED_DEV_WARNINGS.some((text) => message.includes(text));
}

function loadRCTLog() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('react-native/Libraries/Utilities/RCTLog') as RCTLogModule).default;
  } catch {
    return null;
  }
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

  loadRCTLog()?.setWarningHandler((...args: unknown[]) => console.warn(...args));
}
