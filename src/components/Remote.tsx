'use client';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useApp, useToast } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import {
  acceptInvite,
  announcePresence,
  declineInvite,
  inviteDevice,
  listenForInvites,
  localDevice,
  registerDevice,
  type Invite,
  type RemoteCmd,
  type RemoteStatus,
} from '@/lib/realtime';
import { TRACK_COLS, type Track } from '@/lib/types';
import { Modal } from './ui';
import { errMsg } from '@/lib/errors';

type Controller = { friendId: string; deviceName: string; send(c: RemoteCmd): void; close(): void };
type RemoteCtx = {
  controller: Controller | null;
  status: RemoteStatus | null;
  connect(friendId: string, friendName: string, deviceId: string, deviceName: string): Promise<void>;
  disconnect(): void;
  connecting: boolean;
};
const Ctx = createContext<RemoteCtx>({
  controller: null,
  status: null,
  connect: async () => {},
  disconnect: () => {},
  connecting: false,
});
export const useRemote = () => useContext(Ctx);

export function RemoteProvider({ children }: { children: React.ReactNode }) {
  const { sb, uid, me, signedIn } = useApp();
  const toast = useToast();
  const player = usePlayer();
  const pRef = useRef(player);
  pRef.current = player;
  const [invite, setInvite] = useState<Invite | null>(null);
  const [controller, setController] = useState<Controller | null>(null);
  const [status, setStatus] = useState<RemoteStatus | null>(null);
  const [connecting, setConnecting] = useState(false);
  const hosted = useRef<{ status(s: RemoteStatus): void; close(): void } | null>(null);

  // Register this device, announce it as online, and listen for invites.
  useEffect(() => {
    if (!signedIn || !uid || !me) return;
    const d = localDevice(uid);
    registerDevice(sb, uid, d).catch(() => {});
    const stopPresence = announcePresence(sb, uid, d);
    const stopInvites = listenForInvites(sb, uid, d, async (inv) => {
      // Only accepted friends may invite (checked against the database, not the message).
      const { data } = await sb
        .from('friendships')
        .select('id')
        .eq('status', 'accepted')
        .or(
          `and(requester.eq.${inv.from},addressee.eq.${uid}),and(requester.eq.${uid},addressee.eq.${inv.from})`,
        )
        .limit(1);
      if (data?.length) setInvite(inv);
    });
    return () => {
      stopPresence();
      stopInvites();
      hosted.current?.close();
    };
  }, [signedIn, uid, me, sb]);

  // Broadcast what this device is playing back to a controller.
  const nowId = player.current?.id ?? null;
  const nowTitle = player.current ? `${player.current.title} · ${player.current.artist}` : 'Nothing playing';
  const nowPlaying = player.playing;
  useEffect(() => {
    hosted.current?.status({ trackId: nowId, title: nowTitle, playing: nowPlaying });
  }, [nowId, nowTitle, nowPlaying]);

  async function runCmd(c: RemoteCmd) {
    const p = pRef.current;
    if (c.action === 'play') {
      const { data } = await sb.from('tracks').select(TRACK_COLS).in('id', c.ids).eq('status', 'ready');
      const byId = new Map((data as Track[] | null)?.map((t) => [t.id, t]));
      const list = c.ids.map((i) => byId.get(i)).filter(Boolean) as Track[];
      if (list.length) p.play(list, Math.min(c.index, list.length - 1));
    } else if (c.action === 'pause') p.pause();
    else if (c.action === 'resume') p.resume();
    else if (c.action === 'next') p.next();
    else if (c.action === 'prev') p.prev();
    else if (c.action === 'seek') p.seek(c.seconds);
  }

  async function accept() {
    if (!invite) return;
    try {
      hosted.current?.close();
      hosted.current = await acceptInvite(sb, invite, runCmd);
      toast('Connected. Your friend can now play music on this device.', 'ok');
    } catch (e: unknown) {
      toast(errMsg(e), 'error');
    }
    setInvite(null);
  }
  async function decline() {
    if (invite) await declineInvite(sb, invite).catch(() => {});
    setInvite(null);
  }

  async function connect(friendId: string, friendName: string, deviceId: string, deviceName: string) {
    if (!uid) return;
    setConnecting(true);
    try {
      controller?.close();
      const s = await inviteDevice(sb, friendId, deviceId, me?.display_name ?? 'A friend', uid, setStatus);
      setController({ friendId, deviceName: `${friendName}’s ${deviceName}`, send: s.send, close: s.close });
      toast(`Connected to ${friendName}’s device`, 'ok');
    } catch (e: unknown) {
      toast(errMsg(e, 'Could not connect.'), 'error');
    }
    setConnecting(false);
  }
  function disconnect() {
    controller?.close();
    setController(null);
    setStatus(null);
  }

  return (
    <Ctx.Provider value={{ controller, status, connect, disconnect, connecting }}>
      {children}
      {invite && (
        <Modal title="Play music on this device?" onClose={decline}>
          <p className="text-sm text-dim">
            {invite.fromName} wants to play songs on this device. They can start, pause and skip tracks until
            you close the app.
          </p>
          <div className="flex gap-2 mt-5">
            <button className="btn btn-primary flex-1" onClick={accept}>
              Accept
            </button>
            <button className="btn btn-ghost flex-1" onClick={decline}>
              Decline
            </button>
          </div>
        </Modal>
      )}
    </Ctx.Provider>
  );
}
