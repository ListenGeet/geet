# Geet: UX pass

No new dependencies, no database changes, no API changes. Run `npm install && npm run dev` as before.

| Area | Change | Files |
|------|--------|-------|
| Dialogs | Browser `confirm()` popups replaced with in-app confirm dialogs (history, remove song, delete playlist, admin takedown, unfriend). Modals now trap focus, restore focus on close, lock page scroll and swipe down to close on phones. | `ui.tsx`, `Providers.tsx`, 5 call sites |
| Home | Time-of-day greeting, one-tap "Continue listening" card, skeleton loading shelves, desktop arrow buttons on shelves, now-playing state on song cards, real (unbiased) shuffle, guest "Try a preview" button. | `app/page.tsx`, `ui.tsx` |
| Search | No more blank page before typing: recent searches, browse-artists chips and popular songs for everyone. Matching artists appear above song results, with a result count. | `app/search/page.tsx` |
| Friends | Search as you type, online friends listed first with an online count, request count badge. | `app/friends/page.tsx` |
| Navigation | Badge for pending friend requests (sidebar and bottom bar), persistent offline banner, page fade-in, scroll to top on navigation, `/` jumps to search, browser tab shows the playing song. | `Shell.tsx` |
| Player | Swipe up on the mini player to open it. Space / Shift+arrows work without opening the full player. | `PlayerBar.tsx` |
| Chat | Sent messages appear instantly, draft restored if sending fails, back button, Enter ignored while composing with an IME keyboard. | `chat/[friendId]/page.tsx` |
| Assistant | Typing indicator, New chat button, friendly signed-out state, IME-safe Enter. | `assistant/page.tsx` |
