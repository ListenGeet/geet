/* eslint-disable */
// @ts-nocheck
  const handleSignOutOthers = async () => {
    if (!window.confirm('Sign out all other devices?')) return;
    setWorking(true);
    try {
      await api('/api/devices/sign-out-others', { method: 'POST' });
      await loadDevices();
      setMessage('Signed out of other devices.');
    } catch {
      setMessage('Could not sign out other devices.');
    } finally {
      setWorking(false);
    }
  };
