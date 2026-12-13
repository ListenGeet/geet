/* eslint-disable */
// @ts-nocheck
const NotificationsSheet = dynamic(
  () =>
    import('@/components/social/NotificationsSheet').then((module) => module.NotificationsSheet),
  { ssr: false },
);
