# Third-party licences (geet-mobile)

Geet is AGPL-3.0. Every direct dependency is open source. Check `npm ls --all` for the full tree.

| Package                                                                                                                                              | Licence                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| expo, expo-* modules, expo-router                                                                                                                    | MIT                                                     |
| react, react-native, react-dom                                                                                                                       | MIT                                                     |
| @clerk/clerk-expo                                                                                                                                    | MIT (talks to Clerk, a hosted service on the free tier) |
| @tanstack/react-query                                                                                                                                | MIT                                                     |
| zustand                                                                                                                                              | MIT                                                     |
| phosphor-react-native (Phosphor Icons)                                                                                                               | MIT                                                     |
| react-native-svg, react-native-gesture-handler, react-native-reanimated, react-native-worklets, react-native-screens, react-native-safe-area-context | MIT                                                     |
| @react-native-community/netinfo                                                                                                                      | MIT                                                     |
| eslint, eslint-config-expo, typescript, vitest (dev only)                                                                                            | MIT / Apache-2.0                                        |

Fonts (SIL Open Font License 1.1), instanced to static `.ttf` from the web app's variable fonts:
Outfit, Inter, Noto Sans Gurmukhi, Noto Sans Devanagari.

Added in Phase 2: react-native-track-player (Apache-2.0), expo-audio, expo-sqlite, expo-keep-awake, expo-clipboard (MIT).
Added in Phase 3: expo-file-system, expo-document-picker (MIT).
Later phases will add: @supabase/supabase-js (MIT), expo-notifications (MIT).
