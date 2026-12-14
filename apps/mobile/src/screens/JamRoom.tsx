import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CopySimple,
  DotsThree,
  ShareNetwork,
  SignOut,
  SkipBack,
  SkipForward,
  Stop,
  UserPlus,
  UsersThree,
  X,
} from 'phosphor-react-native';
import { errorMessage } from '@/api';
import { useSession } from '@/auth';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { useConfirm } from '@/components/Dialogs';
import { EmptyState } from '@/components/EmptyState';
import { Equalizer } from '@/components/Equalizer';
import { IconButton } from '@/components/IconButton';
import { Menu, MenuRow } from '@/components/MenuRow';
import { PlayButton } from '@/components/PlayButton';
import { ReorderRow } from '@/components/ReorderRow';
import { Sheet } from '@/components/Sheet';
import { useSongPicker } from '@/components/SongPickerSheet';
import { T } from '@/components/Text';
import { toast } from '@/components/Toast';
import { TopBar } from '@/components/TopBar';
import { UserRow } from '@/components/UserRow';
import { WaveformScrubber } from '@/components/WaveformScrubber';
import { useJamActions } from '@/jam/actions';
import { canControl, isHost, JAM_MEMBER_CAP } from '@/jam/state';
import { useJamStore } from '@/jam/store';
import { useLocale } from '@/i18n';
import { jamUrl, personName } from '@/lib/people';
import * as engine from '@/player/engine';
import { usePlayerStore } from '@/player/store';
import type { JamSnapshot } from '@/shared/social';
import { useFriends } from '@/social/hooks';
import { colors, layout } from '@/theme';

function InviteSheet({
  jam,
  open,
  onClose,
}: {
  jam: JamSnapshot;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const jams = useJamActions();
  const friends = useFriends();
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setPicked([]);
  }, [open]);
  const inRoom = new Set(jam.members.map((m) => m.profileId));
  const list = (friends.data?.friends ?? []).filter((f) => !inRoom.has(f.id));
  const send = async () => {
    setBusy(true);
    try {
      await jams.endpoints.invite(jam.id, picked);
      toast(t('jam.invitesSent', { n: picked.length }));
      onClose();
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open={open} onClose={onClose} label={t('jam.invite')}>
      <View style={{ gap: 12, maxHeight: 520 }}>
        <T variant="h2" style={{ paddingHorizontal: 24 }}>
          {t('jam.invite')}
        </T>
        <ScrollView style={{ maxHeight: 320 }}>
          {list.length === 0 ? (
            <EmptyState title={t('jam.noOneToInvite')} />
          ) : (
            list.map((f) => {
              const on = picked.includes(f.id);
              return (
                <Pressable
                  key={f.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() =>
                    setPicked((cur) => (on ? cur.filter((x) => x !== f.id) : [...cur, f.id]))
                  }
                >
                  <UserRow
                    user={f}
                    right={
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          borderWidth: 2,
                          borderColor: on ? colors.accent : colors.lineStrong,
                          backgroundColor: on ? colors.accent : 'transparent',
                        }}
                      />
                    }
                  />
                </Pressable>
              );
            })
          )}
        </ScrollView>
        <View style={{ paddingHorizontal: 24 }}>
          <Button
            label={t('jam.sendInvites')}
            onPress={() => void send()}
            loading={busy}
            disabled={picked.length === 0}
          />
        </View>
      </View>
    </Sheet>
  );
}

export function JamRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const jamId = String(id);
  const { me } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const jams = useJamActions();
  const confirm = useConfirm((s) => s.ask);
  const pick = useSongPicker((s) => s.show);
  const jam = useJamStore((s) => s.jam);
  const phase = useJamStore((s) => s.phase);
  const error = useJamStore((s) => s.error);
  const connection = useJamStore((s) => s.connection);
  const currentJamId = useJamStore((s) => s.jamId);
  const playing = usePlayerStore((s) => s.playing);
  const busy = usePlayerStore((s) => s.buffering || s.loading);
  const positionMs = usePlayerStore((s) => s.positionMs);
  const localId = usePlayerStore((s) => s.queue.current?.id);
  const [menu, setMenu] = useState(false);
  const [members, setMembers] = useState(false);
  const [invite, setInvite] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);

  // Opened by id from somewhere other than create/join (a link or the strip after a restart).
  useEffect(() => {
    if (currentJamId !== jamId) useJamStore.getState().begin(jamId);
  }, [currentJamId, jamId]);
  useEffect(() => setOrder(null), [jam?.queue]);

  const mayControl = jam ? canControl(jam, me?.id) : false;
  const host = jam ? isHost(jam, me?.id) : false;
  const queue = useMemo(() => {
    if (!jam) return [];
    if (!order) return jam.queue;
    const byId = new Map(jam.queue.map((q) => [q.id, q]));
    return order.map((i) => byId.get(i)).filter((q): q is JamSnapshot['queue'][number] => !!q);
  }, [jam, order]);

  const done = () => {
    void jams.dismiss();
    router.replace('/');
  };

  if (phase === 'ended')
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <TopBar back title={t('jam.title')} />
        <EmptyState
          title={t('jam.ended')}
          sentence={t('jam.endedBody')}
          action={<Button label={t('action.done')} onPress={done} />}
        />
      </View>
    );
  if (!jam)
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <TopBar back title={t('jam.title')} />
        {phase === 'error' ? (
          <EmptyState
            image="error"
            title={t('error.title')}
            sentence={error ?? undefined}
            action={
              <Button
                label={t('action.retry')}
                onPress={() => useJamStore.getState().begin(jamId)}
              />
            }
          />
        ) : (
          <View style={{ alignItems: 'center', paddingTop: 96 }}>
            <Equalizer size={48} />
          </View>
        )}
      </View>
    );

  const track = jam.currentTrack;
  const durationMs = track?.durationMs ?? 0;
  const shownPosition = localId === jam.trackId ? positionMs : jam.positionMs;
  const run = (fn: () => Promise<unknown>) => void fn().catch((err) => toast(errorMessage(err)));

  const move = (from: number, to: number) => {
    const ids = queue.map((q) => q.id);
    const [moved] = ids.splice(from, 1);
    if (!moved) return;
    ids.splice(to, 0, moved);
    setOrder(ids);
    run(() => jams.reorderSongs(ids));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TopBar
        back
        title={t('jam.title')}
        right={<IconButton icon={DotsThree} label={t('jam.menu')} onPress={() => setMenu(true)} />}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {connection === 'reconnecting' ? (
          <T
            variant="meta"
            color={colors.danger}
            accessibilityRole="alert"
            style={{ textAlign: 'center', paddingVertical: 6 }}
          >
            {t('jam.reconnecting')}
          </T>
        ) : null}
        <View style={{ alignItems: 'center', gap: 4, paddingTop: 8 }}>
          <T variant="caption" color={colors.text2}>
            {t('jam.code')}
          </T>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('jam.copyCode', { code: jam.code })}
            onPress={() => {
              void Clipboard.setStringAsync(jam.code);
              toast(t('jam.codeCopied'));
            }}
          >
            <T variant="display" style={{ letterSpacing: 6 }}>
              {jam.code}
            </T>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('jam.members', { n: jam.members.length, max: JAM_MEMBER_CAP })}
          onPress={() => setMembers(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            paddingVertical: 12,
          }}
        >
          <View style={{ flexDirection: 'row' }}>
            {jam.members.slice(0, 5).map((m, i) => (
              <View
                key={m.profileId}
                style={{
                  marginLeft: i === 0 ? 0 : -10,
                  borderRadius: 20,
                  borderWidth: 2,
                  borderColor: colors.bg,
                }}
              >
                <Avatar
                  uri={m.user.avatarUrl}
                  name={personName(m.user, '?')}
                  id={m.profileId}
                  size={32}
                />
              </View>
            ))}
          </View>
          <T variant="meta" color={colors.text2}>
            {t('jam.members', { n: jam.members.length, max: JAM_MEMBER_CAP })}
          </T>
        </Pressable>

        <View style={{ alignItems: 'center', gap: 12, paddingHorizontal: 24, paddingTop: 8 }}>
          <Cover uri={track?.coverUrl} title={track?.title ?? 'Jam'} size={240} />
          <View style={{ alignItems: 'center' }}>
            <T variant="h2" numberOfLines={1} style={{ textAlign: 'center' }}>
              {track?.title ?? t('jam.nothingPlaying')}
            </T>
            {track ? (
              <T variant="body" color={colors.text2} numberOfLines={1}>
                {track.artist}
              </T>
            ) : null}
          </View>
          {track ? (
            <View style={{ alignSelf: 'stretch' }}>
              <WaveformScrubber
                trackId={track.id}
                waveform={track.waveform}
                positionMs={shownPosition}
                durationMs={durationMs}
                previewEnding={false}
                onSeek={(ms) => void engine.seek(ms)}
              />
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 24 }}>
            <IconButton
              icon={SkipBack}
              label={t('player.previous')}
              onPress={() => void engine.previous()}
              size={32}
            />
            <PlayButton
              size={64}
              playing={jam.isPlaying && playing}
              busy={busy}
              label={jam.isPlaying ? t('action.pause') : t('action.play')}
              onPress={() => void engine.toggle()}
            />
            <IconButton
              icon={SkipForward}
              label={t('player.next')}
              onPress={() => void engine.next()}
              size={32}
            />
          </View>
          {!mayControl ? (
            <T variant="meta" color={colors.text3} style={{ textAlign: 'center' }}>
              {t('jam.hostControls')}
            </T>
          ) : null}
        </View>

        <View style={{ paddingTop: 24 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: layout.gutter,
              justifyContent: 'space-between',
            }}
          >
            <T variant="h2" accessibilityRole="header">
              {t('jam.upNext')}
            </T>
            <Button
              small
              kind="secondary"
              label={t('jam.addSongs')}
              onPress={() =>
                pick({
                  title: t('jam.addSongs'),
                  multi: true,
                  onPick: (track) =>
                    run(async () => {
                      await jams.addSong(track);
                      toast(t('jam.addedToQueue'));
                    }),
                })
              }
            />
          </View>
          {queue.length === 0 ? (
            <T variant="body" color={colors.text2} style={{ padding: layout.gutter }}>
              {t('jam.queueEmpty')}
            </T>
          ) : (
            queue.map((item, i) => {
              const canRemove = mayControl || item.addedBy?.id === me?.id;
              const row = (
                <View
                  style={{
                    height: 56,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingLeft: layout.gutter,
                    paddingRight: 4,
                  }}
                >
                  <Cover uri={item.track.coverUrl} title={item.track.title} size={40} />
                  <View style={{ flex: 1 }}>
                    <T variant="rowTitle" numberOfLines={1}>
                      {item.track.title}
                    </T>
                    <T variant="meta" color={colors.text2} numberOfLines={1}>
                      {item.addedBy
                        ? t('jam.addedBy', { name: personName(item.addedBy, t('user.someone')) })
                        : item.track.artist}
                    </T>
                  </View>
                  {canRemove ? (
                    <IconButton
                      icon={X}
                      label={t('queue.remove')}
                      onPress={() => run(() => jams.removeSong(item.id))}
                    />
                  ) : null}
                </View>
              );
              return mayControl ? (
                <ReorderRow
                  key={item.id}
                  index={i}
                  count={queue.length}
                  label={item.track.title}
                  onMove={(to) => move(i, to)}
                >
                  {row}
                </ReorderRow>
              ) : (
                <View key={item.id}>{row}</View>
              );
            })
          )}
        </View>
      </ScrollView>

      <Sheet open={menu} onClose={() => setMenu(false)} label={t('jam.menu')}>
        <Menu>
          <MenuRow
            icon={UserPlus}
            label={t('jam.invite')}
            onPress={() => (setMenu(false), setInvite(true))}
          />
          <MenuRow
            icon={ShareNetwork}
            label={t('jam.shareLink')}
            onPress={() => {
              setMenu(false);
              void Share.share({ message: `${t('jam.shareMessage')}\n${jamUrl(jam.code)}` });
            }}
          />
          <MenuRow
            icon={CopySimple}
            label={t('jam.copyLink')}
            onPress={() => {
              setMenu(false);
              void Clipboard.setStringAsync(jamUrl(jam.code));
              toast(t('jam.linkCopied'));
            }}
          />
          <MenuRow
            icon={UsersThree}
            label={t('jam.membersTitle')}
            onPress={() => (setMenu(false), setMembers(true))}
          />
          {host ? (
            <MenuRow
              icon={UsersThree}
              label={
                jam.controls === 'host' ? t('jam.everyoneControls') : t('jam.onlyHostControls')
              }
              onPress={() => {
                setMenu(false);
                run(async () => {
                  const next = jam.controls === 'host' ? 'everyone' : 'host';
                  useJamStore.getState().setJam((c) => (c ? { ...c, controls: next } : c));
                  await jams.endpoints.setControls(jam.id, next);
                });
              }}
            />
          ) : null}
          <MenuRow
            icon={SignOut}
            label={t('jam.leave')}
            destructive={!host}
            onPress={() => {
              setMenu(false);
              confirm({
                title: t('jam.leaveConfirm'),
                confirmLabel: t('jam.leave'),
                destructive: false,
                run: () => void jams.leave().then(() => router.replace('/')),
              });
            }}
          />
          {host ? (
            <MenuRow
              icon={Stop}
              label={t('jam.end')}
              destructive
              onPress={() => {
                setMenu(false);
                confirm({
                  title: t('jam.endConfirm'),
                  confirmLabel: t('jam.end'),
                  run: () =>
                    run(async () => {
                      await jams.end();
                      router.replace('/');
                    }),
                });
              }}
            />
          ) : null}
        </Menu>
      </Sheet>

      <Sheet open={members} onClose={() => setMembers(false)} label={t('jam.membersTitle')}>
        <View style={{ maxHeight: 480 }}>
          <T variant="h2" style={{ paddingHorizontal: 24 }}>
            {t('jam.members', { n: jam.members.length, max: JAM_MEMBER_CAP })}
          </T>
          <ScrollView>
            {jam.members.map((m) => (
              <UserRow key={m.profileId} user={m.user} subtitle={m.isHost ? t('jam.host') : null} />
            ))}
          </ScrollView>
          <View style={{ paddingHorizontal: 24, paddingTop: 8 }}>
            <Button
              kind="secondary"
              label={t('jam.invite')}
              onPress={() => (setMembers(false), setInvite(true))}
            />
          </View>
        </View>
      </Sheet>
      <InviteSheet jam={jam} open={invite} onClose={() => setInvite(false)} />
    </View>
  );
}
