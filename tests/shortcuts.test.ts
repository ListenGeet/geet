import test from 'node:test';
import assert from 'node:assert/strict';
import { SHORTCUT_LIST, matchShortcut, type KeyInfo } from '../src/lib/shortcuts';
import en from '../src/messages/en.json';

const press = (key: string, o: Partial<KeyInfo> = {}) =>
  matchShortcut({
    key,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    defaultPrevented: false,
    tag: 'BODY',
    role: null,
    editable: false,
    dialogOpen: false,
    ...o,
  });

test('plain keys map to their actions', () => {
  assert.equal(press('/'), 'search');
  assert.equal(press('?', { shiftKey: true }), 'help');
  assert.equal(press('m'), 'mute');
  assert.equal(press('M', { shiftKey: true }), 'mute');
  assert.equal(press('ArrowLeft'), 'seekBack');
  assert.equal(press('ArrowRight'), 'seekForward');
});

test('typing in a field never triggers a shortcut', () => {
  for (const tag of ['INPUT', 'TEXTAREA', 'SELECT'])
    for (const k of ['/', '?', 'm', 'ArrowLeft']) assert.equal(press(k, { tag }), null);
  assert.equal(press('m', { editable: true }), null);
});

test('modifier combos and handled events are left to the browser', () => {
  for (const mod of ['ctrlKey', 'metaKey', 'altKey'] as const)
    assert.equal(press('m', { [mod]: true }), null);
  assert.equal(press('/', { defaultPrevented: true }), null);
});

test('an open dialog (full player, lyrics, More sheet, any modal) owns the keyboard', () => {
  for (const k of ['/', '?', 'm', 'ArrowLeft', 'ArrowRight'])
    assert.equal(press(k, { dialogOpen: true }), null);
});

test('arrows are not taken from widgets that use them (seek bar, tabs, menus, radios)', () => {
  for (const role of ['slider', 'tab', 'menuitem', 'listbox', 'radio'])
    assert.equal(press('ArrowRight', { role }), null, role);
  assert.equal(press('ArrowRight', { role: 'button' }), 'seekForward');
  assert.equal(press('ArrowRight', { tag: 'BUTTON' }), 'seekForward');
});

test('Space and Shift+arrows are not handled here (PlayerBar owns them), so nothing fires twice', () => {
  assert.equal(press(' '), null);
  assert.equal(press('ArrowRight', { shiftKey: true }), null);
  assert.equal(press('ArrowLeft', { shiftKey: true }), null);
});

test('every row in the help list has a translated label', () => {
  for (const { id } of SHORTCUT_LIST) assert.ok(id in en.shortcuts, id);
});
