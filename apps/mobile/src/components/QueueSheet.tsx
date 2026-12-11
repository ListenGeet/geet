import { useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import { DotsSixVertical, X } from 'phosphor-react-native';
import type { Track } from '@/api';
import { useLocale } from '@/i18n';
import * as engine from '@/player/engine';
import { remainingContext, type QueueItem } from '@/player/queue';
import { usePlayerStore } from '@/player/store';
import { colors, layout } from '@/theme';
import { Button } from './Button';
import { Cover } from './Cover';
import { Equalizer } from './Equalizer';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Sheet } from './Sheet';
import { T } from './Text';

const ROW = 56;

function Line({ track, current, muted }: { track: Track; current?: boolean; muted?: boolean }) {
  return (
    <>
      <Cover uri={track.coverUrl} title={track.title} size={44} />
      <View style={{ flex: 1 }}>
        <T
          variant="rowTitle"
          color={current ? colors.accent : colors.text}
          numberOfLines={1}
          style={{ opacity: muted ? 0.8 : 1 }}
        >
          {track.title}
        </T>
        <T variant="meta" color={colors.text2} numberOfLines={1}>
          {track.artist}
        </T>
      </View>
    </>
  );
}

/**
 * One reorderable row of "Next in queue". Drag the handle to move (rows are a fixed 56 px, the
 * drop index is derived from the finger travel); swipe the row left to remove. The X button and
 * the accessibility "delete" action do the same for non-touch users.
 */
function QueueRow({
  item,
  index,
  count,
  onRemove,
  onMove,
}: {
  item: QueueItem;
  index: number;
  count: number;
  onRemove: () => void;
  onMove: (to: number) => void;
}) {
  const { t } = useLocale();
  const y = useRef(new Animated.Value(0)).current;
  const x = useRef(new Animated.Value(0)).current;
  const [dragging, setDragging] = useState(false);
  const latest = useRef({ index, count, onMove, onRemove });
  latest.current = { index, count, onMove, onRemove };

  const handle = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => setDragging(true),
      onPanResponderMove: (_, g) => y.setValue(g.dy),
      onPanResponderRelease: (_, g) => {
        const { index: i, count: n, onMove: move } = latest.current;
        const to = Math.max(0, Math.min(n - 1, i + Math.round(g.dy / ROW)));
        y.setValue(0);
        setDragging(false);
        if (to !== i) move(to);
      },
      onPanResponderTerminate: () => {
        y.setValue(0);
        setDragging(false);
      },
    }),
  ).current;

  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dx < -12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_, g) => x.setValue(Math.min(0, g.dx)),
      onPanResponderRelease: (_, g) => {
        if (g.dx < -90) latest.current.onRemove();
        Animated.timing(x, { toValue: 0, duration: 120, useNativeDriver: true }).start();
      },
    }),
  ).current;

  return (
    <Animated.View
      {...swipe.panHandlers}
      accessible={false}
      accessibilityActions={[
        { name: 'delete', label: t('player.removeFromQueue', { title: item.track.title }) },
      ]}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'delete' && onRemove()}
      style={{
        height: ROW,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: layout.gutter,
        backgroundColor: dragging ? colors.raised : colors.surface,
        transform: [{ translateX: x }, { translateY: y }],
        zIndex: dragging ? 5 : 0,
      }}
    >
      <Line track={item.track} />
      <IconButton
        icon={X}
        size={18}
        label={t('player.removeFromQueue', { title: item.track.title })}
        onPress={onRemove}
      />
      <View
        {...handle.panHandlers}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('player.reorder', { title: item.track.title })}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          onMove(
            e.nativeEvent.actionName === 'increment'
              ? Math.min(count - 1, index + 1)
              : Math.max(0, index - 1),
          )
        }
        style={{
          width: layout.minTouch,
          height: ROW,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon as={DotsSixVertical} color={colors.text2} />
      </View>
    </Animated.View>
  );
}

/** Queue sheet (doc 06): Now playing, Next in queue (reorder, swipe-remove, Clear), Next from {source}. */
export function QueueSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLocale();
  const { height } = useWindowDimensions();
  const queue = usePlayerStore((s) => s.queue);
  const source = usePlayerStore((s) => s.source);
  const playing = usePlayerStore((s) => s.playing);
  const rest = remainingContext(queue);
  return (
    <Sheet open={open} onClose={onClose} label={t('player.queue')}>
      <ScrollView
        style={{ maxHeight: height * 0.7 }}
        contentContainerStyle={{ paddingBottom: 8 }}
        scrollEnabled
      >
        {queue.current ? (
          <>
            <T
              variant="caption"
              color={colors.text2}
              style={{ paddingHorizontal: layout.gutter, marginBottom: 4 }}
            >
              {t('player.nowPlaying')}
            </T>
            <View
              style={{
                height: ROW,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingHorizontal: layout.gutter,
              }}
            >
              <Line track={queue.current} current />
              <Equalizer size={14} playing={playing} />
            </View>
          </>
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: layout.gutter,
            marginTop: 12,
          }}
        >
          <T variant="caption" color={colors.text2}>
            {t('player.nextInQueue')}
          </T>
          {queue.userQueue.length ? (
            <Button
              kind="text"
              small
              label={t('player.clearQueue')}
              onPress={engine.clearUserQueue}
            />
          ) : null}
        </View>
        {queue.userQueue.length ? (
          queue.userQueue.map((item, i) => (
            <QueueRow
              key={item.key}
              item={item}
              index={i}
              count={queue.userQueue.length}
              onRemove={() => engine.removeFromQueue(item.key)}
              onMove={(to) => engine.reorderQueue(i, to)}
            />
          ))
        ) : (
          <T
            variant="meta"
            color={colors.text3}
            style={{ paddingHorizontal: layout.gutter, paddingVertical: 8 }}
          >
            {t('player.queueEmpty')}
          </T>
        )}
        {rest.length ? (
          <>
            <T
              variant="caption"
              color={colors.text3}
              style={{ paddingHorizontal: layout.gutter, marginTop: 16, marginBottom: 4 }}
            >
              {t('player.nextFrom', { source })}
            </T>
            {rest.map(({ track, contextIndex }) => (
              <Pressable
                key={`${track.id}:${contextIndex}`}
                accessibilityRole="button"
                onPress={() => void engine.jumpToContext(contextIndex)}
                style={({ pressed }) => ({
                  height: ROW,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingHorizontal: layout.gutter,
                  backgroundColor: pressed ? colors.raised : 'transparent',
                })}
              >
                <Line track={track} muted />
              </Pressable>
            ))}
          </>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}
