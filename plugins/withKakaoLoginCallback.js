const { withAppDelegate } = require('@expo/config-plugins');
const {
  insertContentsInsideSwiftFunctionBlock,
} = require('@expo/config-plugins/build/ios/codeMod');

const KAKAO_IMPORT = 'import kakao_login';
const KAKAO_CALLBACK =
  'if kakao_login.RNKakaoLogins.isKakaoTalkLoginUrl(url) { return kakao_login.RNKakaoLogins.handleOpen(url) }';

function findSwiftClassEnd(contents, className) {
  const classMatch = new RegExp(`class\\s+${className}\\s*:`).exec(contents);
  if (!classMatch) return -1;

  const openingBraceIndex = contents.indexOf('{', classMatch.index);
  if (openingBraceIndex === -1) return -1;

  let braceDepth = 0;
  for (let index = openingBraceIndex; index < contents.length; index += 1) {
    if (contents[index] === '{') braceDepth += 1;
    if (contents[index] === '}') braceDepth -= 1;
    if (braceDepth === 0) return index;
  }

  return -1;
}

function addKakaoCallbackToSwiftAppDelegate(contents) {
  let nextContents = contents;

  if (!nextContents.includes(KAKAO_IMPORT)) {
    nextContents = nextContents.replace('import Expo', `import Expo\n${KAKAO_IMPORT}`);
  }

  if (nextContents.includes(KAKAO_CALLBACK)) {
    return nextContents;
  }

  const contentsWithCallback = insertContentsInsideSwiftFunctionBlock(
    nextContents,
    'application(_:open:options:)',
    KAKAO_CALLBACK,
    { position: 'head' },
  );

  if (contentsWithCallback !== nextContents) {
    return contentsWithCallback;
  }

  const classEndIndex = findSwiftClassEnd(nextContents, 'AppDelegate');
  if (classEndIndex === -1) {
    throw new Error('Unable to find the end of the iOS AppDelegate class.');
  }

  const callbackMethod = `
  override func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    ${KAKAO_CALLBACK}
    return super.application(app, open: url, options: options)
  }
`;

  return `${nextContents.slice(0, classEndIndex)}${callbackMethod}${nextContents.slice(classEndIndex)}`;
}

module.exports = function withKakaoLoginCallback(config) {
  return withAppDelegate(config, (appDelegateConfig) => {
    if (appDelegateConfig.modResults.language !== 'swift') {
      throw new Error('The Kakao login callback plugin requires a Swift AppDelegate.');
    }

    appDelegateConfig.modResults.contents = addKakaoCallbackToSwiftAppDelegate(
      appDelegateConfig.modResults.contents,
    );
    return appDelegateConfig;
  });
};
