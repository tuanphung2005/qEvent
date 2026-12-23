import { router, type Href } from 'expo-router';

/** Pop the active stack when possible; otherwise land on the fallback route. */
export function goBack(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
