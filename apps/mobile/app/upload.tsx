import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FS from 'expo-file-system/legacy';
import { CaretDown, Trash, ArrowClockwise } from 'phosphor-react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage, libraryApi, type UploadItem } from '@/api';
import { useSession } from '@/auth';
import { Button } from '@/components/Button';
import { useConfirm } from '@/components/Dialogs';
import { EmptyState } from '@/components/EmptyState';
import { IconButton } from '@/components/IconButton';
import { LoadingRows } from '@/components/Skeleton';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { useLocale } from '@/i18n';
import {
  isFinal,
  POLL_MAX,
  POLL_MS,
  statusLabel,
  titleFromFilename,
  validateUpload,
  limitField,
} from '@/upload/logic';
import { colors, layout, radii } from '@/theme';

interface Picked {
  name: string;
  uri: string;
  size?: number;
  mime: string;
  title: string;
  artist: string;
  album: string;
  composer: string;
  lyricist: string;
  producer: string;
  music_director: string;
}

function Field({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <T variant="meta" color={colors.text2} style={{ fontFamily: 'Inter-600' }}>
        {label}
      </T>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={label}
        maxLength={120}
        placeholderTextColor={colors.text3}
        selectionColor={colors.accent}
        style={{
          height: 48,
          borderRadius: radii.input,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.line,
          color: colors.text,
          paddingHorizontal: 14,
          fontFamily: 'Inter-400',
          fontSize: 15,
        }}
      />
    </View>
  );
}

/**
 * Upload (doc 05): choose a file, check details, then
 * `POST /api/uploads` -> PUT the file to the signed URL -> `POST /complete` -> poll the status every 2 s.
 * Gated by the API (`canUpload` follows UPLOAD_MODE). Tag reading and the SHA-256 duplicate check
 * from the web page are not ported (see README), so duplicates are caught only by the API's own checks.
 */
export default function UploadScreen() {
  const { api } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const lib = libraryApi(api);
  const askConfirm = useConfirm((s) => s.ask);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const stop = useRef(false);
  useEffect(
    () => () => {
      stop.current = true;
    },
    [],
  );
  const uploads = useQuery({ queryKey: ['uploads'], queryFn: () => lib.uploads() });

  const choose = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'audio/*',
      copyToCacheDirectory: true,
      multiple: false,
    });
    const asset = res.canceled ? null : res.assets[0];
    if (!asset) return;
    setMessage(null);
    setPicked({
      name: asset.name,
      uri: asset.uri,
      size: asset.size,
      mime: asset.mimeType ?? 'application/octet-stream',
      title: titleFromFilename(asset.name),
      artist: '',
      album: '',
      composer: '',
      lyricist: '',
      producer: '',
      music_director: '',
    });
  };

  const run = useCallback(async () => {
    if (!picked) return;
    const check = validateUpload(picked.size, picked);
    if (check === 'too_big') return setMessage(t('up.tooBig'));
    if (check === 'details') return setMessage(t('up.details'));
    setBusy(true);
    setMessage(null);
    try {
      const created = await lib.createUpload({
        fileName: picked.name,
        size: picked.size ?? 0,
        contentType: picked.mime,
        title: limitField(picked.title),
        artist: limitField(picked.artist),
        ...(picked.album.trim() ? { album: limitField(picked.album) } : {}),
        credits: {
          composer: limitField(picked.composer),
          lyricist: limitField(picked.lyricist),
          producer: limitField(picked.producer),
          music_director: limitField(picked.music_director),
        },
      });
      if (created.duplicate) {
        setMessage(t('up.duplicate'));
        setPicked(null);
        return;
      }
      if (!created.uploadUrl || !created.method || !created.headers)
        throw new Error('The upload could not be started.');
      const task = FS.createUploadTask(
        created.uploadUrl,
        picked.uri,
        {
          httpMethod: created.method as 'PUT' | 'POST',
          headers: created.headers,
          uploadType: FS.FileSystemUploadType.BINARY_CONTENT,
        },
        (p) =>
          p.totalBytesExpectedToSend > 0 &&
          setMessage(
            t('up.uploading', {
              name: picked.name,
              pct: Math.round((p.totalBytesSent / p.totalBytesExpectedToSend) * 100),
            }),
          ),
      );
      const sent = await task.uploadAsync();
      if (!sent || sent.status < 200 || sent.status >= 300)
        throw new Error('The file could not be uploaded.');
      await lib.completeUpload(created.trackId);
      setMessage(t('up.queued', { name: picked.name }));
      for (let i = 0; i < POLL_MAX && !stop.current; i++) {
        await new Promise((r) => setTimeout(r, POLL_MS));
        const s = await lib.uploadStatus(created.trackId);
        setMessage(
          s.status === 'ready'
            ? t('up.ready')
            : s.status === 'failed'
              ? `${statusLabel('failed')} · ${s.error ?? t('up.failed')}`
              : `${statusLabel(s.status)} · ${picked.name}`,
        );
        if (isFinal(s.status)) break;
      }
      setPicked(null);
    } catch (err) {
      setMessage(errorMessage(err) || t('up.failed'));
    } finally {
      setBusy(false);
      void uploads.refetch();
    }
  }, [picked, lib, t, uploads]);

  const canUpload = uploads.data?.canUpload;
  const retry = async (item: UploadItem) => {
    try {
      await lib.retryUpload(item.id);
      void uploads.refetch();
    } catch (err) {
      toast(errorMessage(err));
    }
  };
  const del = (item: UploadItem) =>
    askConfirm({
      title: t('up.removeConfirm'),
      confirmLabel: t('up.remove'),
      run: async () => {
        try {
          await lib.deleteUpload(item.id);
          void uploads.refetch();
        } catch (err) {
          toast(errorMessage(err));
        }
      },
    });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <View
        style={{
          height: layout.topBar,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 4,
        }}
      >
        <IconButton icon={CaretDown} label={t('player.close')} onPress={() => router.back()} />
        <T variant="h1" style={{ fontSize: 22, lineHeight: 28 }}>
          {t('lib.upload')}
        </T>
      </View>
      {uploads.isLoading ? (
        <LoadingRows />
      ) : canUpload === false ? (
        <EmptyState
          title={t('up.limited')}
          action={<Button label={t('nav.home')} onPress={() => router.replace('/')} />}
        />
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: layout.gutter,
            gap: 16,
            paddingBottom: insets.bottom + 24,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {!picked ? (
            <View style={{ gap: 8 }}>
              <Button label={t('up.choose')} onPress={() => void choose()} disabled={busy} />
              <T variant="meta" color={colors.text2}>
                {t('up.hint')}
              </T>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              <T variant="meta" color={colors.text2} numberOfLines={1}>
                {picked.name}
              </T>
              <Field
                label={t('up.title')}
                value={picked.title}
                onChangeText={(v) => setPicked({ ...picked, title: v })}
              />
              <Field
                label={t('up.artist')}
                value={picked.artist}
                onChangeText={(v) => setPicked({ ...picked, artist: v })}
              />
              <Field
                label={t('up.album')}
                value={picked.album}
                onChangeText={(v) => setPicked({ ...picked, album: v })}
              />
              <Field
                label="Composer (optional)"
                value={picked.composer}
                onChangeText={(v) => setPicked({ ...picked, composer: v })}
              />
              <Field
                label="Lyricist (optional)"
                value={picked.lyricist}
                onChangeText={(v) => setPicked({ ...picked, lyricist: v })}
              />
              <Field
                label="Producer (optional)"
                value={picked.producer}
                onChangeText={(v) => setPicked({ ...picked, producer: v })}
              />
              <Field
                label="Music director (optional)"
                value={picked.music_director}
                onChangeText={(v) => setPicked({ ...picked, music_director: v })}
              />
              <Button label={t('up.start')} loading={busy} onPress={() => void run()} />
              <Button
                kind="text"
                label={t('action.cancel')}
                disabled={busy}
                onPress={() => setPicked(null)}
              />
            </View>
          )}
          {message ? (
            <T
              variant="meta"
              accessibilityLiveRegion="polite"
              color={message.startsWith(statusLabel('failed')) ? colors.danger : colors.text2}
            >
              {message}
            </T>
          ) : null}
          <T variant="h2" style={{ marginTop: 8 }}>
            {t('lib.uploads')}
          </T>
          {uploads.data?.items.length ? (
            uploads.data.items.map((item) => (
              <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <T variant="rowTitle" numberOfLines={1}>
                    {item.title}
                  </T>
                  <T
                    variant="meta"
                    color={item.status === 'failed' ? colors.danger : colors.text2}
                    numberOfLines={2}
                  >
                    {item.artist} · {statusLabel(item.status)}
                    {item.status === 'failed' && item.error ? ` · ${item.error}` : ''}
                  </T>
                </View>
                {item.status === 'failed' ? (
                  <IconButton
                    icon={ArrowClockwise}
                    label={t('lib.retry')}
                    onPress={() => void retry(item)}
                  />
                ) : null}
                <IconButton
                  icon={Trash}
                  color={colors.danger}
                  label={t('up.remove')}
                  onPress={() => del(item)}
                />
              </View>
            ))
          ) : (
            <T variant="meta" color={colors.text3}>
              {t('up.empty')}
            </T>
          )}
        </ScrollView>
      )}
      <Pressable accessibilityElementsHidden style={{ height: 0 }} />
    </View>
  );
}
