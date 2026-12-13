/* eslint-disable */
// @ts-nocheck
  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean || !isValidJamCode(clean)) {
      setError('Please enter a valid 6-character code.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const jam = await api<{ id: string }>('/api/jams/join', {
        method: 'POST',
        body: { code: clean },
      });
      router.push(`/jam/${jam.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join jam');
      setLoading(false);
    }
  };
