import { describe, expect, it } from 'vitest';
import {
  CORS_HEADERS,
  CORS_MAX_AGE_SECONDS,
  CORS_METHODS,
  corsHeaders,
  parseOrigins,
} from './cors';
import { adminEnv, apiEnv, assertEnv, validateEnv, webEnv, type EnvRule } from './env';
import {
  isNonProductionHost,
  isUuid,
  normalizeUsername,
  parseProfilePatch,
  RESERVED_USERNAMES,
  USERNAME_PROBLEM_TEXT,
  usernameProblem,
} from './profile';
import {
  cleanMessageBody,
  cleanSuggestionNote,
  generateJamCode,
  isValidJamCode,
  JAM_CODE_ALPHABET,
  MAX_MESSAGE_CHARS,
  MAX_SUGGESTION_NOTE_CHARS,
} from './social';

/** Small deterministic generator so the "random" tests never flake. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('usernames', () => {
  describe('reserved names', () => {
    it.each([...RESERVED_USERNAMES])('%s is reserved', (name) => {
      // Names shorter than 3 characters fail the length rule first.
      const expected = name.length < 3 ? 'too_short' : 'reserved';
      expect(usernameProblem(name)).toBe(expected);
    });
    it('keeps the list free of uppercase and padding', () => {
      for (const name of RESERVED_USERNAMES) expect(name).toBe(name.trim().toLowerCase());
    });
  });

  describe('valid names', () => {
    it.each([
      'abc',
      'hardeep',
      'user_1',
      'a.b.c',
      'x'.repeat(20),
      '123',
      '___',
      '...',
      'a1b2c3',
      'punjabi.fan',
      'gurpreet_s',
      'jass.manak',
      'sidhu99',
      'dj_geet',
      'm0use',
      'two.words',
      'under_score',
      'z9z',
    ])('%s is accepted', (name) => {
      expect(usernameProblem(name)).toBeNull();
    });
  });

  describe('length limits', () => {
    it.each([
      ['', 'too_short'],
      ['a', 'too_short'],
      ['ab', 'too_short'],
      ['abc', null],
      ['a'.repeat(19), null],
      ['a'.repeat(20), null],
      ['a'.repeat(21), 'too_long'],
      ['a'.repeat(100), 'too_long'],
    ])('length %#', (name, expected) => {
      expect(usernameProblem(name)).toBe(expected);
    });
  });

  describe('characters', () => {
    it.each([
      'UPPER',
      'Mixed',
      'has space',
      'tab\there',
      'dash-name',
      'at@sign',
      'emoji😀x',
      'ਪੰਜਾਬੀ',
      'हिन्दी',
      'semi;colon',
      'slash/name',
      'back\\slash',
      'quote"s',
      "apos'trophe",
      'plus+sign',
      'percent%',
      'a,b,c',
      'new\nline',
      'nul\0char',
      'café',
      'ñandú',
      '<script>',
      'a b',
      ' lead',
      'trail ',
    ])('%j is refused', (name) => {
      expect(usernameProblem(name)).toBe('characters');
    });
  });

  describe('normalizeUsername', () => {
    it.each([
      ['  Hardeep ', 'hardeep'],
      ['@hardeep', 'hardeep'],
      ['@@x', '@x'],
      ['ABC', 'abc'],
      ['', ''],
      ['   ', ''],
      ['\tJass\n', 'jass'],
      ['@ Spaced', ' spaced'],
      ['mixed_Case.Name', 'mixed_case.name'],
    ])('%j becomes %j', (input, expected) => {
      expect(normalizeUsername(input)).toBe(expected);
    });
    it('makes a reserved name reserved even when typed loudly', () => {
      expect(usernameProblem(normalizeUsername('  @ADMIN '))).toBe('reserved');
    });
    it('is idempotent', () => {
      for (const input of ['  A  ', '@b', 'C_d.E']) {
        expect(normalizeUsername(normalizeUsername(input))).toBe(normalizeUsername(input));
      }
    });
  });

  it('has plain-words text for every problem', () => {
    for (const key of ['too_short', 'too_long', 'characters', 'reserved'] as const) {
      expect(USERNAME_PROBLEM_TEXT[key]).toMatch(/\.$/);
    }
  });
});

describe('parseProfilePatch', () => {
  const ok = (body: unknown) => {
    const result = parseProfilePatch(body);
    if (!result.ok) throw new Error(result.message);
    return result.value;
  };
  const message = (body: unknown) => {
    const result = parseProfilePatch(body);
    return result.ok ? null : result.message;
  };

  describe('body shape', () => {
    it.each([null, undefined, 'text', 42, true, [], [{}]])('refuses %j', (body) => {
      expect(message(body)).toBe('Send a JSON object.');
    });
    it('refuses an empty object', () => {
      expect(message({})).toBe('Nothing to change.');
    });
    it.each(['username', 'role', 'id', 'avatarUrl', 'displayname', '__proto__x', 'email', 'admin'])(
      'refuses the unknown key %s',
      (key) => {
        expect(message({ [key]: 'x' })).toBe(`"${key}" can't be changed here.`);
      },
    );
    it('names the unknown key even next to valid keys', () => {
      expect(message({ displayName: 'A', role: 'admin' })).toContain('role');
    });
  });

  describe('displayName', () => {
    it.each([
      ['A', 'A'],
      ['  Hardeep   Singh ', 'Hardeep Singh'],
      ['a\n\tb', 'a b'],
      ['x'.repeat(60), 'x'.repeat(60)],
      ['ਹਰਦੀਪ', 'ਹਰਦੀਪ'],
      ['😀', '😀'],
    ])('accepts %j', (input, expected) => {
      expect(ok({ displayName: input }).displayName).toBe(expected);
    });
    it.each(['', '   ', '\n', 'x'.repeat(61), 'y'.repeat(500)])('refuses %j', (input) => {
      expect(message({ displayName: input })).toBe('Display name must be 1 to 60 characters.');
    });
    it.each([1, null, true, [], {}])('refuses the non-string %j', (input) => {
      expect(message({ displayName: input })).toBe('Display name must be text.');
    });
  });

  describe('language', () => {
    it.each(['en', 'pa', 'hi'])('accepts %s', (language) => {
      expect(ok({ language }).language).toBe(language);
    });
    it.each(['fr', 'EN', '', 'english', null, 1, 'pa '])('refuses %j', (language) => {
      expect(message({ language })).toBe('Language must be en, pa or hi.');
    });
  });

  describe('musicLanguages', () => {
    it('accepts codes and removes duplicates', () => {
      expect(ok({ musicLanguages: ['pa', 'hi', 'pa', 'en'] }).musicLanguages).toEqual([
        'pa',
        'hi',
        'en',
      ]);
    });
    it('accepts an empty list', () => {
      expect(ok({ musicLanguages: [] }).musicLanguages).toEqual([]);
    });
    it('accepts exactly 12 entries', () => {
      const codes = Array.from({ length: 12 }, (_, i) => `a${String.fromCharCode(97 + i)}`);
      expect(ok({ musicLanguages: codes }).musicLanguages).toHaveLength(12);
    });
    it('refuses 13 entries', () => {
      const codes = Array.from({ length: 13 }, (_, i) => `a${String.fromCharCode(97 + i)}`);
      expect(message({ musicLanguages: codes })).toMatch(/up to 12/);
    });
    it.each<unknown[]>(
      [['PA'], ['p'], ['punj'], ['p1'], ['pa-IN'], [''], [1], [null], ['pa', 3]].map((entry) => [
        entry,
      ]),
    )('refuses %j', (value) => {
      expect(message({ musicLanguages: value })).toMatch(/Music languages/);
    });
    it.each(['pa', 5, null, {}])('refuses the non-array %j', (value) => {
      expect(message({ musicLanguages: value })).toMatch(/Music languages/);
    });
  });

  describe('favouriteArtists', () => {
    it('trims and removes duplicates', () => {
      expect(
        ok({ favouriteArtists: [' Diljit ', 'Diljit', 'AP Dhillon'] }).favouriteArtists,
      ).toEqual(['Diljit', 'AP Dhillon']);
    });
    it('accepts 50 names', () => {
      expect(
        ok({ favouriteArtists: Array.from({ length: 50 }, (_, i) => `n${i}`) }).favouriteArtists,
      ).toHaveLength(50);
    });
    it('refuses 51 names', () => {
      expect(message({ favouriteArtists: Array.from({ length: 51 }, (_, i) => `n${i}`) })).toMatch(
        /up to 50/,
      );
    });
    it('accepts an 80 character name and refuses 81', () => {
      expect(ok({ favouriteArtists: ['a'.repeat(80)] }).favouriteArtists).toHaveLength(1);
      expect(message({ favouriteArtists: ['a'.repeat(81)] })).toMatch(/Favourite artists/);
    });
    it.each([[''], ['   '], [1], [null]])('refuses the entry %j', (entry) => {
      expect(message({ favouriteArtists: [entry] })).toMatch(/Favourite artists/);
    });
  });

  describe('choices', () => {
    it.each(['friends', 'nobody'])('showListening accepts %s', (value) => {
      expect(ok({ showListening: value }).showListening).toBe(value);
    });
    it.each(['everyone', '', null, 1, 'Friends'])('showListening refuses %j', (value) => {
      expect(message({ showListening: value })).toBe('Show listening must be friends or nobody.');
    });
    it.each(['everyone', 'nobody'])('acceptRequests accepts %s', (value) => {
      expect(ok({ acceptRequests: value }).acceptRequests).toBe(value);
    });
    it.each(['friends', '', null, 0, 'Everyone'])('acceptRequests refuses %j', (value) => {
      expect(message({ acceptRequests: value })).toBe(
        'Accept requests must be everyone or nobody.',
      );
    });
  });

  describe('booleans', () => {
    it.each(['emailNews', 'autoplaySimilar', 'showLyrics', 'keepScreenAwake'])(
      '%s takes true and false',
      (key) => {
        expect(ok({ [key]: true })).toEqual({ [key]: true });
        expect(ok({ [key]: false })).toEqual({ [key]: false });
      },
    );
    it.each(['emailNews', 'autoplaySimilar', 'showLyrics', 'keepScreenAwake'])(
      '%s refuses non-booleans',
      (key) => {
        for (const value of ['true', 1, 0, null, 'yes', [], {}]) {
          expect(message({ [key]: value })).toMatch(/must be true or false/);
        }
      },
    );
  });

  describe('onboarded', () => {
    it('accepts true', () => {
      expect(ok({ onboarded: true }).onboarded).toBe(true);
    });
    it.each([false, 'true', 1, null, undefined])('refuses %j', (value) => {
      expect(message({ onboarded: value })).toBe('Onboarded can only be set to true.');
    });
  });

  it('applies several fields at once', () => {
    expect(ok({ displayName: ' A ', language: 'pa', showLyrics: false, onboarded: true })).toEqual({
      displayName: 'A',
      language: 'pa',
      showLyrics: false,
      onboarded: true,
    });
  });
});

describe('ids and hosts', () => {
  it.each([
    '123e4567-e89b-12d3-a456-426614174000',
    '00000000-0000-0000-0000-000000000000',
    'FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF',
    'abcdefab-abcd-abcd-abcd-abcdefabcdef',
  ])('%s is a UUID', (value) => {
    expect(isUuid(value)).toBe(true);
  });
  it.each([
    '',
    'not-a-uuid',
    '123e4567e89b12d3a456426614174000',
    '123e4567-e89b-12d3-a456-42661417400',
    '123e4567-e89b-12d3-a456-4266141740000',
    'g23e4567-e89b-12d3-a456-426614174000',
    ' 123e4567-e89b-12d3-a456-426614174000',
    "123e4567-e89b-12d3-a456-426614174000'; drop table x",
  ])('%j is not a UUID', (value) => {
    expect(isUuid(value)).toBe(false);
  });

  it.each([
    ['http://localhost:3000', true],
    ['http://127.0.0.1:3001', true],
    ['https://geet-git-x.vercel.app', true],
    ['https://listengeet.com', false],
    ['https://api.listengeet.com', false],
    ['https://evilvercel.app', false],
    ['https://vercel.app.evil.com', false],
    ['not a url', false],
    ['', false],
    [undefined, false],
  ])('isNonProductionHost(%j) is %s', (url, expected) => {
    expect(isNonProductionHost(url)).toBe(expected);
  });
});

describe('jam codes', () => {
  it('uses an alphabet without look-alike characters', () => {
    for (const bad of ['0', 'O', '1', 'I', 'L', 'l', 'o'])
      expect(JAM_CODE_ALPHABET).not.toContain(bad);
    expect(new Set(JAM_CODE_ALPHABET).size).toBe(JAM_CODE_ALPHABET.length);
  });

  it('generates 500 valid six character codes', () => {
    const random = mulberry32(42);
    for (let i = 0; i < 500; i += 1) {
      const code = generateJamCode(random);
      expect(code).toHaveLength(6);
      expect(isValidJamCode(code)).toBe(true);
    }
  });

  it('almost never repeats across 2000 codes', () => {
    const random = mulberry32(7);
    const seen = new Set(Array.from({ length: 2000 }, () => generateJamCode(random)));
    expect(seen.size).toBeGreaterThan(1990);
  });

  it('uses every character of the alphabet over many codes', () => {
    const random = mulberry32(99);
    const used = new Set(Array.from({ length: 400 }, () => generateJamCode(random)).join(''));
    expect(used.size).toBe(JAM_CODE_ALPHABET.length);
  });

  it('is stable at the extremes of the random range', () => {
    expect(generateJamCode(() => 0)).toBe('AAAAAA');
    expect(generateJamCode(() => 0.999999)).toBe('999999');
  });

  it.each(['ABCDEF', 'abcdef', ' abcdef ', 'K3M9PQ', '234567'])('accepts %j', (code) => {
    expect(isValidJamCode(code)).toBe(true);
  });
  it.each([
    '',
    'ABCDE',
    'ABCDEFG',
    'ABCDE0',
    'ABCDEO',
    'ABCDE1',
    'ABCDEI',
    'ABCDEL',
    'AB CDE',
    'ABC-DE',
    'ABCDÉF',
  ])('refuses %j', (code) => {
    expect(isValidJamCode(code)).toBe(false);
  });
});

describe('chat and suggestion text', () => {
  it.each([
    ['hi', 'hi'],
    ['  hi  ', 'hi'],
    ['a\nb', 'a\nb'],
    ['ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ'],
    ['x'.repeat(MAX_MESSAGE_CHARS), 'x'.repeat(MAX_MESSAGE_CHARS)],
  ])('cleanMessageBody accepts %j', (raw, body) => {
    expect(cleanMessageBody(raw)).toEqual({ ok: true, body });
  });
  it.each([
    '',
    ' ',
    '\n\t ',
    'x'.repeat(MAX_MESSAGE_CHARS + 1),
    ` ${'x'.repeat(MAX_MESSAGE_CHARS + 1)} `,
  ])('cleanMessageBody refuses %j', (raw) => {
    expect(cleanMessageBody(raw).ok).toBe(false);
  });
  it('counts the limit after trimming', () => {
    expect(cleanMessageBody(` ${'x'.repeat(MAX_MESSAGE_CHARS)} `).ok).toBe(true);
  });

  it.each([undefined, '', '   ', '\n'])('cleanSuggestionNote treats %j as no note', (raw) => {
    expect(cleanSuggestionNote(raw)).toEqual({ ok: true, note: null });
  });
  it('cleanSuggestionNote trims and accepts the limit', () => {
    expect(cleanSuggestionNote('  hear this  ')).toEqual({ ok: true, note: 'hear this' });
    expect(cleanSuggestionNote('n'.repeat(MAX_SUGGESTION_NOTE_CHARS)).ok).toBe(true);
  });
  it('cleanSuggestionNote refuses a note over the limit', () => {
    const result = cleanSuggestionNote('n'.repeat(MAX_SUGGESTION_NOTE_CHARS + 1));
    expect(result.ok).toBe(false);
  });
});

describe('CORS', () => {
  describe('parseOrigins', () => {
    it.each([
      [undefined, []],
      ['', []],
      ['   ', []],
      [',', []],
      ['https://a.test', ['https://a.test']],
      ['https://a.test/', ['https://a.test']],
      [' https://a.test , https://b.test/ ', ['https://a.test', 'https://b.test']],
      ['https://a.test,,https://b.test', ['https://a.test', 'https://b.test']],
    ])('%j parses to %j', (value, expected) => {
      expect(parseOrigins(value)).toEqual(expected);
    });
  });

  describe('corsHeaders', () => {
    const allowed = ['https://listengeet.com', 'http://localhost:3000'];
    it.each(allowed)('allows %s', (origin) => {
      const headers = corsHeaders(origin, allowed);
      expect(headers).toMatchObject({
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': CORS_METHODS,
        'Access-Control-Allow-Headers': CORS_HEADERS,
        'Access-Control-Max-Age': String(CORS_MAX_AGE_SECONDS),
        Vary: 'Origin',
      });
    });
    it.each([
      null,
      '',
      'https://evil.test',
      'https://listengeet.com.evil.test',
      'http://listengeet.com',
      'https://LISTENGEET.COM',
      'https://listengeet.com/',
      'null',
      '*',
    ])('refuses %j', (origin) => {
      expect(corsHeaders(origin, allowed)).toBeNull();
    });
    it('refuses everything when nothing is allowed', () => {
      expect(corsHeaders('https://listengeet.com', [])).toBeNull();
    });
    it('never turns on credentials', () => {
      expect(corsHeaders(allowed[0] ?? '', allowed)).not.toHaveProperty(
        'Access-Control-Allow-Credentials',
      );
    });
    it('never answers with a wildcard origin', () => {
      expect(corsHeaders(allowed[0] ?? '', allowed)?.['Access-Control-Allow-Origin']).not.toBe('*');
    });
  });
});

describe('environment rules', () => {
  const valid: Record<string, string> = {
    NEXT_PUBLIC_APP_URL: 'https://listengeet.com',
    NEXT_PUBLIC_API_URL: 'https://api.listengeet.com',
    NEXT_PUBLIC_MEDIA_URL: 'https://media.listengeet.com',
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_abcdefghijkl',
    NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key-12345',
    CORS_ORIGINS: 'https://listengeet.com,https://admin.listengeet.com',
    MEDIA_SIGNING_SECRET: 's'.repeat(32),
    CLERK_SECRET_KEY: 'sk_test_12345678',
    CLERK_WEBHOOK_SECRET: 'w'.repeat(16),
    CRON_SECRET: 'c'.repeat(24),
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
    RESEND_API_KEY: 're_12345678',
    RESEND_WEBHOOK_SECRET: 'r'.repeat(16),
    UNSUBSCRIBE_SECRET: 'u'.repeat(24),
    EMAIL_FROM_SECURITY: 'Geet Security <security@listengeet.com>',
    EMAIL_FROM_HELLO: 'Geet <hello@listengeet.com>',
    EMAIL_FROM_MARKETING: 'Geet News <marketing@listengeet.com>',
    EMAIL_FROM_COPYRIGHT: 'Geet Copyright <copyright@listengeet.com>',
    EMAIL_FROM_ALERTS: 'Geet Alerts <alerts@listengeet.com>',
    EMAIL_REPLY_TO_SUPPORT: 'support@listengeet.com',
    ADMIN_EMAILS: 'owner@listengeet.com',
    AI_API_KEY: 'ai-key-12345',
    AI_MODEL: 'model',
    AI_MODEL_FALLBACK: 'fallback',
    MARKETING_POSTAL_ADDRESS: 'Ludhiana, India',
    WIKIMEDIA_CONTACT: 'me@listengeet.com',
  };

  const suites: [string, EnvRule[]][] = [
    ['web', webEnv],
    ['admin', adminEnv],
    ['api', apiEnv],
  ];

  for (const [app, rules] of suites) {
    describe(app, () => {
      it('passes with a complete valid environment', () => {
        expect(validateEnv(rules, valid)).toEqual([]);
      });
      it.each(rules.map((rule) => rule.name))('reports %s when missing', (name) => {
        const env = { ...valid };
        delete env[name];
        expect(validateEnv(rules, env)).toEqual([`${name} is missing`]);
      });
      it.each(rules.map((rule) => rule.name))('treats an empty %s as missing', (name) => {
        expect(validateEnv(rules, { ...valid, [name]: '' })).toEqual([`${name} is missing`]);
      });
      it.each(
        rules
          .filter((rule) => rule.minLength)
          .map((rule) => [rule.name, rule.minLength ?? 0] as const),
      )('rejects a short %s', (name, min) => {
        const problems = validateEnv(rules, { ...valid, [name]: 'x'.repeat(min - 1) });
        expect(problems).toEqual([`${name} must be at least ${min} characters`]);
      });
      it('never prints a secret value', () => {
        const env = { ...valid, CLERK_SECRET_KEY: 'short', CRON_SECRET: 'tiny-secret' };
        expect(validateEnv(rules, env).join(' ')).not.toMatch(/short|tiny-secret/);
      });
    });
  }

  it.each(['not a url', 'ftp://x.test', 'javascript:alert(1)', 'listengeet.com'])(
    'refuses %j as a URL',
    (value) => {
      expect(validateEnv(webEnv, { ...valid, NEXT_PUBLIC_APP_URL: value })).toHaveLength(1);
    },
  );
  it.each(['sk_live_x', 'abc', 'PK_test'])('refuses %j as a Clerk publishable key', (value) => {
    expect(
      validateEnv(webEnv, { ...valid, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: value }),
    ).toHaveLength(1);
  });
  it.each(['https://a.test,', ',https://a.test', 'https://a.test,,https://b.test', 'a.test'])(
    'refuses %j as CORS_ORIGINS',
    (value) => {
      expect(validateEnv(apiEnv, { ...valid, CORS_ORIGINS: value })).toHaveLength(1);
    },
  );
  it.each([
    'security@listengeet.com',
    'Geet <>',
    'Geet security@listengeet.com',
    '<a@b.c>',
    'Geet <a b@c.d>',
  ])('refuses %j as a sender', (value) => {
    expect(validateEnv(apiEnv, { ...valid, EMAIL_FROM_HELLO: value })).toHaveLength(1);
  });

  describe('assertEnv', () => {
    it('returns true for a valid environment', () => {
      expect(assertEnv('api', apiEnv, valid)).toBe(true);
    });
    it('throws when REQUIRE_ENV=1 and something is missing', () => {
      expect(() => assertEnv('api', apiEnv, { REQUIRE_ENV: '1' })).toThrow(/\[api\] environment:/);
    });
    it('only logs when REQUIRE_ENV is not 1', () => {
      expect(assertEnv('api', apiEnv, { REQUIRE_ENV: '0' })).toBe(false);
    });
  });
});
