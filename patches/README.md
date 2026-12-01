# Dependency patches

## `expo-modules-core+58.2.0.patch`

### Why this patch exists

On iOS development builds, Kakao login could terminate the app while Expo's
network inspector was intercepting the Kakao SDK request. The crash occurred on
the `com.apple.NSURLSession-delegate` queue with the following relevant stack:

```text
dispatch_assert_queue
Alamofire.Session.request(for:)
Alamofire.SessionDelegate.urlSession(_:task:didSendBodyData:...)
ExpoRequestInterceptorProtocol.urlSession(_:task:didSendBodyData:...)
```

Expo's interceptor forwards an upload-progress callback to the original native
SDK delegate. The Kakao SDK uses Alamofire, whose delegate expects that callback
on its own queue. Forwarding it from Expo's interceptor queue violates that
expectation and causes the assertion failure.

The patch makes Expo's `didSendBodyData` interceptor callback a no-op. It is a
local workaround for the same upload-progress forwarding area discussed in
[expo/expo#36908](https://github.com/expo/expo/issues/36908). The upstream code
was originally added to address
[expo/expo#28269](https://github.com/expo/expo/issues/28269).

### Impact

- Kakao login requests and other network requests still run normally.
- Upload-progress events forwarded through Expo's iOS network inspector are
  disabled while this patch is applied.
- Development network inspection can therefore omit upload progress. The patch
  does not remove application-level uploads or their responses.
- The modified file belongs to Expo DevTools, so the workaround is relevant to
  development builds rather than the production request path.

### Maintenance

This patch targets exactly `expo-modules-core@58.2.0`. Whenever Expo SDK or
`expo-modules-core` is upgraded:

1. Reproduce Kakao login on an iOS development build without this patch.
2. Check the Expo release notes and linked upstream issues for a native fix.
3. Remove the patch if the crash no longer occurs.
4. If it is still required, regenerate the patch for the installed version and
   verify that only upload-progress forwarding is disabled.

`patch-package` runs during `postinstall`; an incompatible dependency update is
expected to fail there instead of silently skipping this workaround.
