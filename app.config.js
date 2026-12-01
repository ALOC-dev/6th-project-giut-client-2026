const KAKAO_LOGIN_PLUGIN = '@react-native-seoul/kakao-login';

module.exports = ({ config }) => {
  const kakaoNativeAppKey = process.env.KAKAO_NATIVE_APP_KEY;
  if (!kakaoNativeAppKey) {
    throw new Error('KAKAO_NATIVE_APP_KEY is required to configure Kakao login.');
  }

  return {
    ...config,
    plugins: config.plugins?.map((plugin) => {
      if (!Array.isArray(plugin) || plugin[0] !== KAKAO_LOGIN_PLUGIN) return plugin;

      return [
        KAKAO_LOGIN_PLUGIN,
        {
          ...plugin[1],
          kakaoAppKey: kakaoNativeAppKey,
        },
      ];
    }),
  };
};
