'use client';

import { useAuth } from '@clerk/nextjs';
import { useEffect, useState } from 'react';
import { MCP_DEFAULT_SCOPES, MCP_SCOPES } from '@geet/shared';

type Pending = {
  clientName: string;
  redirectUri: string;
  scope: string[];
  expiresAt: string;
  clientCreatedAt?: string;
};

const apiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '');
const labels: Record<string, string> = {
  'catalogue:read': 'Read music catalogue',
  'library:read': 'Read my favourites, history and playlists',
  'social:read': 'Read friends activity allowed by their privacy',
  'playlists:write': 'Create playlists and add songs',
  'docs:read': 'Read Geet documentation',
};

export default function ConnectPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [pending, setPending] = useState<Pending | null>(null);
  const [scopes, setScopes] = useState<string[]>([...MCP_DEFAULT_SCOPES]);
  const [error, setError] = useState('');
  const [requestId, setRequestId] = useState('');

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.replace(`/sign-in?redirect_url=${next}`);
      return;
    }
    const id = new URL(window.location.href).searchParams.get('request');
    if (!id) {
      setError('This authorization request is invalid or expired.');
      return;
    }
    setRequestId(id);
    void (async () => {
      try {
        const token = await getToken();
        const response = await fetch(
          `${apiUrl}/api/mcp-oauth/pending?request=${encodeURIComponent(id)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!response.ok) throw new Error('This authorization request is invalid or expired.');
        const data = (await response.json()) as Pending;
        setPending(data);
        setScopes(data.scope.filter((scope) => scope !== 'playlists:write'));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Authorization failed.');
      }
    })();
  }, [isLoaded, isSignedIn, getToken]);

  const finish = async (deny = false) => {
    setError('');
    try {
      const token = await getToken();
      const response = await fetch(`${apiUrl}/api/mcp-oauth/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ request: requestId, deny, scopes }),
      });
      const data = (await response.json()) as { redirectUrl?: string; error?: string };
      if (!response.ok || !data.redirectUrl) throw new Error('Authorization failed.');
      window.location.assign(data.redirectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authorization failed.');
    }
  };

  if (!isLoaded)
    return <main style={{ maxWidth: 720, margin: '48px auto', padding: '0 20px' }}>Loading…</main>;
  return (
    <main
      style={{
        maxWidth: 720,
        margin: '48px auto',
        padding: '0 20px',
        fontFamily: 'system-ui,sans-serif',
      }}
    >
      <h1>Connect an AI assistant</h1>
      {error ? (
        <p role="alert" style={{ color: '#b42318' }}>
          {error}
        </p>
      ) : null}
      {pending ? (
        <>
          <p>
            <strong>{pending.clientName}</strong> wants to act as you in Geet.
          </p>
          <p>
            Redirect host:{' '}
            <code>{new URL(pending.redirectUri).hostname || pending.redirectUri}</code>
          </p>
          {pending.clientCreatedAt &&
          Date.now() - new Date(pending.clientCreatedAt).getTime() < 24 * 60 * 60 * 1000 ? (
            <p role="note">
              This app was registered recently. Confirm that you recognize it before approving
              access.
            </p>
          ) : null}
          <fieldset style={{ border: 0, padding: 0 }}>
            <legend>
              <strong>Choose what to share</strong>
            </legend>
            {MCP_SCOPES.map((scope) => (
              <label key={scope} style={{ display: 'block', margin: '12px 0' }}>
                <input
                  type="checkbox"
                  checked={scopes.includes(scope)}
                  onChange={(event) =>
                    setScopes((current) =>
                      event.target.checked
                        ? [...new Set([...current, scope])]
                        : current.filter((item) => item !== scope),
                    )
                  }
                />{' '}
                {labels[scope]} <code>{scope}</code>
              </label>
            ))}
          </fieldset>
          <p>Creating or changing playlists requires the separate write approval above.</p>
          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            <button
              type="button"
              onClick={() => void finish(false)}
              style={{ padding: '12px 18px', fontWeight: 700 }}
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => void finish(true)}
              style={{ padding: '12px 18px' }}
            >
              Deny
            </button>
          </div>
        </>
      ) : !error ? (
        <p>Loading consent…</p>
      ) : null}
    </main>
  );
}
