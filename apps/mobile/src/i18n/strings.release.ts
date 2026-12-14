/** Phase 6 strings: track page, push notification settings. Punjabi and Hindi are drafts for native review. */
export const enRelease = {
  "track.missing": "We couldn't find that song.",
  "push.settings": "Push notifications",
  "push.thisPhone": "Notify me on this phone",
  "push.blocked": "Notifications are blocked for Geet. Allow them in your phone's settings.",
  "push.unavailable": "Notifications aren't set up in this version of the app.",
  "push.failed": "Couldn't turn on notifications. Try again.",
  "push.cat.messages": "Messages",
  "push.cat.friend_requests": "Friend requests",
  "push.cat.jams": "Jam invites",
  "push.cat.suggestions": "Song suggestions",
} as const;

export const paRelease: Record<keyof typeof enRelease, string> = {
  "track.missing": "ਉਹ ਗਾਣਾ ਨਹੀਂ ਲੱਭਿਆ।",
  "push.settings": "ਪੁਸ਼ ਸੂਚਨਾਵਾਂ",
  "push.thisPhone": "ਇਸ ਫ਼ੋਨ 'ਤੇ ਸੂਚਨਾਵਾਂ ਭੇਜੋ",
  "push.blocked": "Geet ਲਈ ਸੂਚਨਾਵਾਂ ਬੰਦ ਹਨ। ਫ਼ੋਨ ਦੀਆਂ ਸੈਟਿੰਗਾਂ ਵਿੱਚ ਇਜਾਜ਼ਤ ਦਿਓ।",
  "push.unavailable": "ਐਪ ਦੇ ਇਸ ਸੰਸਕਰਣ ਵਿੱਚ ਸੂਚਨਾਵਾਂ ਚਾਲੂ ਨਹੀਂ ਹਨ।",
  "push.failed": "ਸੂਚਨਾਵਾਂ ਚਾਲੂ ਨਹੀਂ ਹੋਈਆਂ। ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
  "push.cat.messages": "ਸੁਨੇਹੇ",
  "push.cat.friend_requests": "ਦੋਸਤੀ ਦੀਆਂ ਬੇਨਤੀਆਂ",
  "push.cat.jams": "ਜੈਮ ਦੇ ਸੱਦੇ",
  "push.cat.suggestions": "ਗਾਣਿਆਂ ਦੇ ਸੁਝਾਅ",
};

export const hiRelease: Record<keyof typeof enRelease, string> = {
  "track.missing": "वह गाना नहीं मिला।",
  "push.settings": "पुश सूचनाएँ",
  "push.thisPhone": "इस फ़ोन पर सूचनाएँ भेजें",
  "push.blocked": "Geet के लिए सूचनाएँ बंद हैं। फ़ोन की सेटिंग में अनुमति दें।",
  "push.unavailable": "ऐप के इस संस्करण में सूचनाएँ चालू नहीं हैं।",
  "push.failed": "सूचनाएँ चालू नहीं हो सकीं। फिर कोशिश करें।",
  "push.cat.messages": "संदेश",
  "push.cat.friend_requests": "दोस्ती के अनुरोध",
  "push.cat.jams": "जैम के न्योते",
  "push.cat.suggestions": "गानों के सुझाव",
};
