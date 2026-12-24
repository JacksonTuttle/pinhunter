import { useState } from 'react';
import { View } from 'react-native';
import { Button, Tap, Txt, styles } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { ChevronRight } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import type { Link, Member } from '@/services/friends';
import { relativeLabel, type Length } from '../play/golf';
import { Initials } from '../profile/Initials';
import { compareFriends, type SharedResults, type Period } from './leaderboardModel';

export function postDate(timestamp: number) {
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function CompareScores({
  me,
  links,
  results,
  holes,
  period,
}: {
  me: Member;
  links: Link[];
  results: SharedResults;
  holes: Length;
  period: Period;
}) {
  const [picker, show] = useState(false);
  const [selected, select] = useState('');
  const friends = links
    .filter((l) => l.kind === 'friend')
    .sort((a, b) => a.name.localeCompare(b.name));
  const match = compareFriends(me, links, selected, results, holes);
  function close() {
    show(false);
    select('');
  }
  if (!friends.length) return null;
  const gap = match?.difference;
  const summary =
    gap === undefined
      ? 'Both golfers need a shared score for this period.'
      : gap === 0
        ? 'Tied for best score'
        : (gap < 0 ? 'You lead by ' : 'You trail by ') +
          Math.abs(gap) +
          (Math.abs(gap) === 1 ? ' stroke' : ' strokes');
  return (
    <>
      <Tap style={styles.between} onPress={() => show(true)}>
        <Txt variant="strong" color={c.lightGold} style={{ flex: 1 }}>
          Compare with a friend
        </Txt>
        <ChevronRight size={18} color={c.gold} />
      </Tap>
      {picker && (
        <Sheet
          title={match ? 'Head to head' : 'Choose a friend'}
          close={close}
          scrollKey={match ? 1 : 0}
        >
          <Txt color={c.secondary}>
            {holes} holes · {period === 'All time' ? period : 'This ' + period.toLowerCase()} ·
            Gross score to par
          </Txt>
          {!match ? (
            friends.map((f) => (
              <Tap key={f.peer} onPress={() => select(f.peer)} style={styles.row}>
                <Initials name={f.name} />
                <View style={{ flex: 1 }}>
                  <Txt variant="strong">{f.name}</Txt>
                  {f.handle && (
                    <Txt variant="caption" color={c.secondary}>
                      @{f.handle}
                    </Txt>
                  )}
                </View>
                <ChevronRight size={18} color={c.gold} />
              </Tap>
            ))
          ) : (
            <>
              <Txt accessibilityRole="header" variant="heading">
                {summary}
              </Txt>
              {[
                { name: 'You', player: match.mine },
                { name: match.friend.name, player: match.theirs },
              ].map(({ name, player }, i) => (
                <View style={{ gap: space.sm }} key={i}>
                  <View style={styles.line} />
                  <View style={styles.between}>
                    <Txt variant="subheading" style={{ flex: 1 }}>
                      {name}
                    </Txt>
                    <Txt variant="number" color={c.lightGold}>
                      {player.best === undefined ? '—' : relativeLabel(player.best)}
                    </Txt>
                  </View>
                  <Txt variant="caption" color={c.secondary}>
                    {player.latest?.published
                      ? 'Last shared ' +
                        relativeLabel(player.latest.relative) +
                        ' · ' +
                        postDate(player.latest.published) +
                        ' UTC'
                      : player.best === undefined
                        ? 'No score shared'
                        : 'Publication date unavailable'}
                  </Txt>
                </View>
              ))}
              <Txt variant="caption" color={c.secondary}>
                Compares your best shared scores. Courses, tees and handicaps can differ.
              </Txt>
              <Button label="Choose another friend" secondary onPress={() => select('')} />
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
