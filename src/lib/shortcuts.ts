/** Global keyboard shortcuts. The decision logic is a pure function so it can be tested without a browser. */
export type ShortcutAction = 'search' | 'help' | 'seekBack' | 'seekForward' | 'mute';

export type KeyInfo = {
  key: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
  /** Tag name and ARIA role of the focused element. */
  tag: string;
  role: string | null;
  editable: boolean;
  /** Any modal (full-screen player, lyrics, menus, the More sheet) is open: it owns the keyboard. */
  dialogOpen: boolean;
};

const TEXT_TAGS = /^(INPUT|TEXTAREA|SELECT)$/;
// Widgets that use the arrow keys themselves (the seek bar, tabs, menus, radio groups...).
const ARROW_ROLES =
  /^(slider|spinbutton|tab|tablist|menu|menubar|menuitem|menuitemradio|menuitemcheckbox|listbox|option|radio|radiogroup|combobox|grid|tree|treeitem)$/;

/**
 * What a key press should do, or null to leave it alone.
 * Space and Shift+arrows (play/pause, previous/next) stay in PlayerBar, and the full-screen player has its own keys:
 * this covers the rest, so no key is handled twice.
 */
export function matchShortcut(k: KeyInfo): ShortcutAction | null {
  if (k.defaultPrevented || k.ctrlKey || k.metaKey || k.altKey || k.dialogOpen) return null;
  if (k.editable || TEXT_TAGS.test(k.tag)) return null;
  if (k.key === '/') return 'search';
  if (k.key === '?') return 'help';
  if (k.key.toLowerCase() === 'm') return 'mute';
  if (!k.shiftKey && (k.key === 'ArrowLeft' || k.key === 'ArrowRight')) {
    if (k.role && ARROW_ROLES.test(k.role)) return null;
    return k.key === 'ArrowLeft' ? 'seekBack' : 'seekForward';
  }
  return null;
}

export const SEEK_STEP_S = 5;

/** What the help dialog lists. Each combo is keys pressed together; combos are alternatives. 'space' is translated. */
export const SHORTCUT_LIST = [
  { id: 'playPause', combos: [['space']] },
  { id: 'seek', combos: [['←'], ['→']] },
  {
    id: 'trackChange',
    combos: [
      ['Shift', '←'],
      ['Shift', '→'],
    ],
  },
  { id: 'mute', combos: [['M']] },
  { id: 'search', combos: [['/']] },
  { id: 'help', combos: [['?']] },
  { id: 'volume', combos: [['↑'], ['↓']] },
  { id: 'lyrics', combos: [['L']] },
] as const;

export const SHORTCUTS_EVENT = 'geet:shortcuts';
export const openShortcuts = () => window.dispatchEvent(new Event(SHORTCUTS_EVENT));
