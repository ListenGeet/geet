/* eslint-disable */
// @ts-nocheck
const PlayerChrome = dynamic(
  () => import('@/components/player/PlayerChrome').then((module) => module.PlayerChrome),
  { ssr: false },
);
