# Manual test plan: Phases 4 and 5

Needs two phones (or one phone and one emulator) signed in as two different people, A and B, plus a guest session. Cannot be covered by unit tests.

## Friends and chat
1. Guest: Friends and Ask tabs show the sign-in gate. Bell is not shown.
2. A: Friends > Add friend > B's username. B: badge appears on the Friends tab within 60 s; bell shows 1; Requests tab shows A.
3. B accepts from the bell sheet (inline buttons). A: B is in the list. Both: pull to refresh works.
4. A scans or opens B's profile link `https://listengeet.com/u/<name>`: public profile opens in the app; "Add friend" is disabled for an existing friend.
5. A opens Messages, sends text. B (thread open): message appears without refresh; A sees "Seen" within about 20 s. Typing indicator shows on B while A types.
6. A sends a song from the picker: card shows cover and title; B taps it and it plays. A long-presses a message > delete: B sees "Message deleted".
7. Block: A blocks B from the friend sheet. B can no longer message A (API error is shown as a toast).
8. Airplane mode on A: offline banner; sending shows the plain error and keeps the text.

## Presence and suggestions
9. A plays a full song. B's Friends tab shows A under "Listening now" within about a minute; tapping plays the same song. A pauses: row disappears.
10. A taps a track's "..." > Suggest to a friend, picks B with a note. B: bell shows the suggestion; tapping plays it.
11. Report a song (guest and signed in): choose a reason, send; success toast.

## Jams
12. A: Jam > Start a jam (with a song loaded). Code shown. B: Jam > Join with code (and via `https://listengeet.com/j/<CODE>`, and via the invite notification).
13. Both hear the song within about 100 to 300 ms of each other (clap test with headphones on one ear each). Pause on A pauses B. Seek on A moves B.
14. B (member, host mode) presses play/next in the room, mini player and the lock-screen notification: toast "Only the host can change songs", nothing changes.
15. A: menu > Let everyone control playback. B can now pause, seek, skip.
16. Add songs from both phones; A drags to reorder; B sees the new order. B removes own song.
17. Let a song end with a queue: next song starts on both. Without a queue: room parks paused at the end.
18. Background B's app for 2 minutes while playing: audio continues, room changes (pause on A) still reach B. Pause B, background 2 minutes, return: state is reloaded and synced.
19. Kill the network on B for 30 s, restore: "Reconnecting…" shows then disappears, playback re-syncs.
20. Jam strip: leave the room screen (back) while in the jam: strip shows above the mini player; tapping returns. Leave jam: strip disappears, playback pauses.
21. A ends the jam: B sees "Jam ended", song paused locally. A 9th person joining gets the full-room error.
22. Drift: keep two phones playing the same jam song for 10 minutes: no audible echo or drift, and no stuck speed-up (rate returns to normal after every correction).

## Ask Geet
23. Guest: gate. Signed in: tap a starter; cards appear with real songs; tap plays; "..." opens the track menu.
24. "Make a playlist from my favourites": proposal card; nothing is saved until "Create playlist" is tapped; then it appears in Library.
25. After 25 questions: "5 questions left today". At the limit: input disabled with the "Back tomorrow" line.
26. Kill and reopen the app: last 20 turns are restored. New chat clears them.
