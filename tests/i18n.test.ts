import test from 'node:test';
import assert from 'node:assert/strict';
import en from '../src/messages/en.json';
import pa from '../src/messages/pa.json';
import hi from '../src/messages/hi.json';
import { DEFAULT_LOCALE, LOCALES, pickLocale } from '../src/i18n/config';

type Tree = { [k: string]: string | Tree };
const flat = (t: Tree, prefix = ''): Record<string, string> =>
  Object.entries(t).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix + k;
    return typeof v === 'string' ? { ...acc, [key]: v } : { ...acc, ...flat(v, `${key}.`) };
  }, {});
// Names of the {placeholders} in an ICU message (plural branches and `#` are skipped on purpose: they differ per language).
const placeholders = (msg: string) => [...msg.matchAll(/\{(\w+)(?:,|\})/g)].map((m) => m[1]).sort();

const files: Record<string, Record<string, string>> = { en: flat(en), pa: flat(pa), hi: flat(hi) };

test('every locale has exactly the English keys', () => {
  const keys = Object.keys(files.en).sort();
  for (const l of LOCALES) assert.deepEqual(Object.keys(files[l]).sort(), keys, `${l} keys differ from en`);
});

test('no message is empty', () => {
  for (const l of LOCALES)
    for (const [k, v] of Object.entries(files[l])) assert.ok(v.trim().length > 0, `${l}.${k} is empty`);
});

test('translations keep the same {placeholders} as English', () => {
  for (const l of LOCALES)
    for (const [k, v] of Object.entries(files[l]))
      assert.deepEqual(placeholders(v), placeholders(files.en[k]), `${l}.${k} placeholders differ`);
});

test('pa and hi are translated, not copies of English (brand name excepted)', () => {
  for (const l of ['pa', 'hi'])
    for (const [k, v] of Object.entries(files[l]))
      if (/[A-Za-z]{4,}/.test(files.en[k].replace(/\{[^}]*\}/g, '')) && v === files.en[k])
        assert.fail(`${l}.${k} is still English`);
});

test('pickLocale: cookie wins, then Accept-Language by q, then English', () => {
  assert.equal(pickLocale('pa', 'hi'), 'pa');
  assert.equal(pickLocale(undefined, 'hi-IN,hi;q=0.9,en;q=0.8'), 'hi');
  assert.equal(pickLocale(undefined, 'fr;q=0.9,pa-IN;q=0.8'), 'pa');
  assert.equal(pickLocale(undefined, 'en;q=0.5,hi;q=0.9'), 'hi');
  assert.equal(pickLocale(undefined, 'hi;q=0'), DEFAULT_LOCALE);
  assert.equal(pickLocale('xx', 'de'), DEFAULT_LOCALE);
  assert.equal(pickLocale(undefined, null), DEFAULT_LOCALE);
  assert.equal(pickLocale(undefined, '*'), DEFAULT_LOCALE);
});
