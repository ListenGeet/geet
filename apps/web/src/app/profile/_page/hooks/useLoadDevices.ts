/* eslint-disable */
// @ts-nocheck
  const loadDevices = async () => {
    if (status !== 'ready') return;
    try {
      const data = await api<{ items: SignInDeviceItem[] }>('/api/devices');
      setDevices(data.items ?? []);
    } catch {
      // ignore
    }
  };
