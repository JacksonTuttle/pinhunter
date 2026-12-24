import { router } from 'expo-router';
import { sharedLogin } from '@/services/accounts';
import { useFriends } from '../friends/FriendsProvider';
import { useRef, useState } from 'react';
import { Platform, ScrollView, Share, View } from 'react-native';
import { PracticeFocus } from '../training/PracticeFocus';
import { Button, Tap, Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { useGame } from '@/services/GameProvider';
import { useHandicap } from '../stats/HandicapRow';
import { handicapLabel } from '../profile/profile';
import { relativeLabel, type Round } from './golf';
import { resultName } from './scoring';
import { recap } from './recap';
import { ScoreMark, scoreColor } from './ScoreMark';
import { Sheet } from '@/ui/Sheet';

export function RoundRecap({
  round,
  card,
  edit,
}: {
  round: Round;
  card: () => void;
  edit: (slot: number) => void;
}) {
  const { data } = useGame();
  const { account } = useFriends();
  const [preview, show] = useState(false),
    [failed, fail] = useState(false);
  const busy = useRef(false);
  const handicap = useHandicap();
  const result = recap(round, data.rounds);
  if (!result) return null;
  const { total, best, change, drive, penalties, fairway, greens, buckets, message, gpsEstimates } =
    result;
  async function share() {
    if (busy.current) return;
    busy.current = true;
    fail(false);
    try {
      if (Platform.OS === 'web') await navigator.share({ text: message });
      else await Share.share({ message });
      show(false);
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) fail(true);
    } finally {
      busy.current = false;
    }
  }
  return (
    <>
      <View style={{ gap: space.sm }}>
        <View style={[styles.row, { flexWrap: 'wrap', alignItems: 'baseline' }]}>
          <Txt variant="number" style={{ fontSize: 60 }}>
            {total.strokes}
          </Txt>
          <Txt variant="number" color={c.lightGold}>
            {relativeLabel(total.relative)}
          </Txt>
          <Txt color={c.secondary}>Par {total.par}</Txt>
        </View>
        {result.personalBest && (
          <Txt variant="strong" color={c.mint}>
            Best {round.scores.length}-hole result to par so far
          </Txt>
        )}
        {change !== undefined && (
          <Txt color={c.secondary}>
            {change === 0
              ? 'Matched your previous ' + round.scores.length + '-hole score to par.'
              : Math.abs(change) +
                ' ' +
                (Math.abs(change) === 1 ? 'stroke' : 'strokes') +
                (change < 0 ? ' better' : ' higher') +
                ' to par than your previous ' +
                round.scores.length +
                '-hole round.'}
          </Txt>
        )}
      </View>
      <View style={styles.group}>
        {result.splits.map((split) => (
          <View key={split.start} style={{ gap: space.xs }}>
            <View style={[styles.between, { flexWrap: 'wrap' }]}>
              <Txt variant="subheading">{split.label}</Txt>
              <Txt variant="strong" color={c.lightGold}>
                {split.strokes} strokes · {relativeLabel(split.relative)}
              </Txt>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: space.xs }}
            >
              {split.holes.map((h, i) => (
                <Tap
                  key={h.hole}
                  onPress={() => edit(split.start + i)}
                  accessibilityLabel={
                    'Edit hole ' +
                    h.hole +
                    ', ' +
                    h.strokes +
                    ' strokes, ' +
                    resultName(h.strokes, h.par)
                  }
                  style={{ alignItems: 'center', gap: space.xs, paddingVertical: space.xs }}
                >
                  <Txt variant="caption" color={c.secondary}>
                    {h.hole}
                  </Txt>
                  <ScoreMark {...h} scale={1} />
                </Tap>
              ))}
            </ScrollView>
          </View>
        ))}
        <Txt variant="caption" color={c.secondary}>
          Swipe through the holes. Tap a score to review or edit it.
        </Txt>
      </View>
      <View style={{ gap: space.sm }}>
        <Txt variant="heading">Scoring</Txt>
        {buckets.map(
          ({ name, count }, i) =>
            count > 0 && (
              <View
                key={name}
                style={styles.between}
                accessible
                accessibilityLabel={name + ', ' + count + ' holes'}
              >
                <Txt style={{ flex: 1 }}>{name}</Txt>
                <View style={{ flex: 1, height: 6, backgroundColor: c.elevated }}>
                  <View
                    style={{
                      height: 6,
                      backgroundColor: scoreColor(i - 2),
                      width: `${(100 * count) / round.scores.length}%`,
                    }}
                  />
                </View>
                <Txt variant="strong" style={{ minWidth: 25, textAlign: 'right' }}>
                  {count}
                </Txt>
              </View>
            ),
        )}
      </View>
      <View style={styles.group}>
        <View style={styles.line} />
        <View style={styles.between}>
          <View style={{ flex: 1 }}>
            <Txt color={c.secondary}>Best hole · {best.hole}</Txt>
            <Txt variant="heading">{resultName(best.strokes, best.par)}</Txt>
          </View>
          <ScoreMark {...best} scale={1} quick />
        </View>
        {drive && (
          <Line
            name={'Longest GPS drive · Hole ' + drive.hole}
            value={drive.yards + ' ±' + drive.error + ' yd'}
          />
        )}
        <Line name="Putts" value={total.putts} />
        {penalties !== undefined && <Line name="Penalty strokes logged" value={penalties} />}
        {fairway.count > 0 && (
          <Line name="Fairways hit" value={fairway.hits + ' of ' + fairway.count} />
        )}
        {greens.count > 0 && (
          <Line name="Greens in regulation" value={greens.hits + ' of ' + greens.count} />
        )}
        {!!gpsEstimates && (
          <Txt variant="caption" color={c.secondary}>
            Includes unconfirmed GPS estimates. Review them on your scorecard.
          </Txt>
        )}
        {handicap && (
          <Line
            name="Current handicap estimate"
            value={
              handicap.value === undefined
                ? handicap.recent.length + ' of 3 scores'
                : handicapLabel(handicap.value)
            }
          />
        )}
      </View>
      <PracticeFocus rounds={[round]} />
      <Button label="View scorecard" onPress={card} />
      <Button
        secondary
        label="Share result"
        onPress={() => {
          fail(false);
          show(true);
        }}
      />
      {sharedLogin && account && (
        <Tap
          style={{ justifyContent: 'center' }}
          onPress={() =>
            router.navigate({ pathname: '/events', params: { board: String(round.scores.length) } })
          }
        >
          <Txt variant="strong" color={c.lightGold}>
            Open Friends leaderboard
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            Choose a score there to share it. Nothing posts automatically.
          </Txt>
        </Tap>
      )}
      {preview && (
        <Sheet title="Share result" close={() => show(false)}>
          <Txt selectable>{message}</Txt>
          {failed || (Platform.OS === 'web' && !navigator.share) ? (
            <Txt color={c.secondary}>
              Sharing is unavailable. Select the result above to copy it.
            </Txt>
          ) : (
            <Button label="Share" onPress={share} />
          )}
        </Sheet>
      )}
    </>
  );
}
function Line({ name, value }: { name: string; value: string | number }) {
  return (
    <View style={[styles.between, { flexWrap: 'wrap' }]}>
      <Txt color={c.secondary}>{name}</Txt>
      <Txt variant="strong">{value}</Txt>
    </View>
  );
}
