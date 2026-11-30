export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    const url = new URL(path, 'giutclient://app');
    if (url.protocol === 'giutclient:' && url.pathname === '/oauth') {
      return null;
    }
  } catch {
    return path;
  }

  return path;
}
