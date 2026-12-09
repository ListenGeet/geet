import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

/** True unless the device reports no connection (doc 10: offline strip). */
export function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(
    () =>
      NetInfo.addEventListener((s) =>
        setOnline(s.isConnected !== false && s.isInternetReachable !== false),
      ),
    [],
  );
  return online;
}
