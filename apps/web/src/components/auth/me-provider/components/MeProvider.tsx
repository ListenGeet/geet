/* eslint-disable */
// @ts-nocheck
export function MeProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [me, setMe] = useState<MeDto | null>(null);
  const [status, setStatus] = useState<Status>('loading');

  const api = useCallback<MeState['api']>(
    (path, options = {}) => callApi(path, { ...options, token: () => getToken() }),
    [getToken],
  );

  const refresh = useCallback(async () => {
    try {
      setMe(await api<MeDto>('/api/me'));
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [api]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setMe(null);
      setStatus('guest');
      return;
    }
    void refresh();
  }, [isLoaded, isSignedIn, refresh]);

  const value = useMemo(() => ({ me, status, setMe, refresh, api }), [me, status, refresh, api]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
