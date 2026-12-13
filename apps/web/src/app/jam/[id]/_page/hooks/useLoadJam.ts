/* eslint-disable */
// @ts-nocheck
  const loadJam = async () => {
    if (status !== 'ready') return;
    try {
      const snapshot = await api<JamSnapshot>(`/api/jams/${jamId}`);
      setJam(snapshot);
      if (snapshot.endedAt) setJamEnded(true);
      return snapshot;
    } catch {
      setJamEnded(true);
      return null;
    } finally {
      setLoading(false);
    }
  };
