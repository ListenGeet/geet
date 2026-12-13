/* eslint-disable */
// @ts-nocheck
function subscriptionKeys(subscription: PushSubscription) {
  const p256dh = subscription.getKey('p256dh');
  const auth = subscription.getKey('auth');
  if (!p256dh || !auth) return null;
  const base64Url = (key: ArrayBuffer) =>
    btoa(String.fromCharCode(...new Uint8Array(key)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  return { p256dh: base64Url(p256dh), auth: base64Url(auth) };
}
