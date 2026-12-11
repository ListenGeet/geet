import { useEffect, useRef } from 'react';
import { FlatList, Pressable, ScrollView } from 'react-native';
import { currentLyricIndex, lyricsFooter, type Lyrics } from '@/player/lyrics';
import * as engine from '@/player/engine';
import { usePlayerStore } from '@/player/store';
import { colors, layout } from '@/theme';
import { T } from './Text';

const PAUSE_AUTOSCROLL_MS = 4000;

/**
 * Lyrics panel (doc 06). Synced: current line white Outfit 700 22, others text-3 at 20; auto-scrolls
 * to centre the current line; tap a line to seek; touching the list pauses auto-scroll for 4 s.
 * Plain: static Inter 18/28. Footer names the source.
 */
export function LyricsView({ lyrics }: { lyrics: Lyrics }) {
  const positionMs = usePlayerStore((s) => s.positionMs);
  const list = useRef<FlatList>(null);
  const pausedUntil = useRef(0);
  const synced = lyrics.synced && lyrics.synced.length > 0 ? lyrics.synced : null;
  const active = synced ? currentLyricIndex(synced, positionMs) : -1;
  const footer = lyricsFooter(lyrics.source);

  useEffect(() => {
    if (!synced || active < 0 || Date.now() < pausedUntil.current) return;
    list.current?.scrollToIndex({ index: active, viewPosition: 0.5, animated: true });
  }, [active, synced]);

  const Footer = footer ? (
    <T variant="meta" color={colors.text3} style={{ paddingVertical: 24, textAlign: 'center' }}>
      {footer}
    </T>
  ) : null;

  if (!synced) {
    return (
      <ScrollView contentContainerStyle={{ padding: layout.gutter + 8 }}>
        <T variant="body" style={{ fontSize: 18, lineHeight: 28 }}>
          {lyrics.plain ?? ''}
        </T>
        {Footer}
      </ScrollView>
    );
  }
  return (
    <FlatList
      ref={list}
      data={synced}
      keyExtractor={(_, i) => String(i)}
      onScrollBeginDrag={() => (pausedUntil.current = Date.now() + PAUSE_AUTOSCROLL_MS)}
      onScrollToIndexFailed={() => undefined}
      contentContainerStyle={{ paddingHorizontal: layout.gutter + 8, paddingVertical: 80 }}
      ListFooterComponent={Footer ?? undefined}
      renderItem={({ item, index }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => void engine.seek(item.t_ms)}
          style={{ paddingVertical: 8 }}
        >
          <T
            variant="h2"
            color={index === active ? colors.text : colors.text3}
            style={{ fontSize: index === active ? 22 : 20, lineHeight: index === active ? 30 : 28 }}
          >
            {item.line}
          </T>
        </Pressable>
      )}
    />
  );
}
