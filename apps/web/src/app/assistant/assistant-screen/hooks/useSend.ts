/* eslint-disable */
// @ts-nocheck
  const send = useCallback(
    async (text: string, history: Message[] = messages) => {
      const content = text.trim();
      if (!content || busy || remaining === 0) return;
      const next: Message[] = [...history, { role: 'user' as const, content }].slice(-20);
      setMessages(next);
      setInput('');
      setError('');
      setNotice('');
      setBusy(true);
      const thisRequest = ++requestId.current;
      try {
        const token = await getToken();
        const response = await fetch(`${apiBase()}/api/ai/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            messages: next.map(({ role, content: message }) => ({ role, content: message })),
          }),
        });
        if (!response.ok) {
          const result = (await response.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new Error(result?.error?.message ?? 'Ask Geet is busy. Try again in a minute.');
        }
        if (!response.body) throw new Error('Ask Geet is busy. Try again in a minute.');
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let answer = '';
        let cards: Card[] = [];
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let split = buffer.indexOf('\n\n');
          while (split >= 0) {
            const frame = buffer.slice(0, split);
            buffer = buffer.slice(split + 2);
            const event = /^event: (.+)$/m.exec(frame)?.[1];
            const data = /^data: (.+)$/m.exec(frame)?.[1];
            if (event && data) {
              const value = JSON.parse(data) as unknown;
              if (event === 'text') answer += value as string;
              if (event === 'cards') cards = value as Card[];
              if (event === 'done') setRemaining((value as { remaining: number }).remaining);
            }
            split = buffer.indexOf('\n\n');
          }
        }
        if (thisRequest === requestId.current)
          setMessages([...next, { role: 'assistant' as const, content: answer, cards }].slice(-20));
      } catch (cause) {
        if (thisRequest === requestId.current)
          setError(
            cause instanceof Error ? cause.message : 'Ask Geet is busy. Try again in a minute.',
          );
      } finally {
        if (thisRequest === requestId.current) setBusy(false);
      }
    },
    [busy, getToken, messages, remaining],
  );
