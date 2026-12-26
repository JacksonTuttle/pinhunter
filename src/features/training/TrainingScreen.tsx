import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { drills } from '@/data/mock';
import { useGame } from '@/services/GameProvider';
import { Button, Screen, Tap, Txt, styles } from '@/ui/components';
import { ArrowRight, ChevronRight, CircleCheck, Circle } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { photos } from '@/ui/photos';
import { colors as c } from '@/ui/theme';
import { completedSteps, goal, markStep, recommend, weekMinutes, type Drill } from './practice';

const lessons: Record<string, { category: string; photo: number }> = {
  pace: { category: 'Putting', photo: photos.practice },
  wedges: { category: 'Short game', photo: photos.aerial },
  tee: { category: 'Driving', photo: photos.swing },
};

export default function TrainingScreen() {
  const { data, update } = useGame();
  const [opened, setOpened] = useState<Drill | null>(null);
  const { drill, reason } = recommend(data);
  const total = drills.reduce((n, d) => n + d.steps.length, 0);
  const done = drills.reduce((n, d) => n + completedSteps(d, data.steps), 0);
  const minutes = weekMinutes(data, new Date());
  return (
    <Screen title="Training" compactTitle="Training" demo={false}>
      <Tap style={styles.between} onPress={() => router.push('/practice-log')}>
        <View style={{ flex: 1 }}>
          <Txt color={c.lightGold} variant="strong">
            Practice journal
          </Txt>
          <Txt color={c.secondary} variant="caption">
            Indoor sessions · Club distances
          </Txt>
        </View>
        <ChevronRight size={20} color={c.lightGold} />
      </Tap>
      <Tap style={{ overflow: 'hidden', borderRadius: 10 }} onPress={() => setOpened(drill)}>
        <Image
          accessible={false}
          source={lessons[drill.id]!.photo}
          style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
        />
        <LinearGradient
          colors={['#06121DAA', '#06121D22', '#06121DEB']}
          style={{ padding: 16, gap: 5, minHeight: 190 }}
        >
          <Txt variant="label" color={c.lightGold}>
            {done === total ? 'SESSION COMPLETE' : 'NEXT DRILL'}
          </Txt>
          <View style={{ flex: 1 }} />
          <View style={styles.between}>
            <Txt variant="title" style={{ fontSize: 28, flex: 1 }}>
              {drill.name}
            </Txt>
            <ArrowRight size={22} color={c.lightGold} />
          </View>
          <Txt variant="caption">
            {drill.minutes} min · {lessons[drill.id]!.category}
          </Txt>
        </LinearGradient>
      </Tap>
      <Txt color={c.secondary}>{reason}</Txt>
      {done < total && (
        <Txt variant="strong" color={c.lightGold}>
          {drill.steps.find((_, i) => !data.steps.includes(drill.id + i))}
        </Txt>
      )}
      <View style={{ gap: 10 }}>
        <View style={styles.between}>
          <Txt variant="heading" style={{ flex: 1 }}>
            Planned minutes
          </Txt>
          <Txt variant="strong" color={c.lightGold}>
            {minutes} / {goal} min
          </Txt>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Weekly practice goal"
          accessibilityValue={{ min: 0, max: goal, now: Math.min(goal, minutes) }}
          style={{ borderRadius: 6, height: 7, backgroundColor: c.stroke, overflow: 'hidden' }}
        >
          <LinearGradient
            colors={[c.gold, c.lightGold]}
            style={{ height: 7, width: `${Math.min(100, (minutes / goal) * 100)}%` }}
          />
        </View>
        <Txt variant="caption" color={c.secondary}>
          Finish a drill to add its planned minutes. Resets Monday.
        </Txt>
      </View>
      <View>
        <View style={[styles.between, { paddingBottom: 6 }]}>
          <Txt variant="heading">Other drills</Txt>
          <Txt variant="caption" color={c.secondary}>
            {done} / {total} steps
          </Txt>
        </View>
        {drills
          .filter((d) => d.id !== drill.id)
          .map((d) => {
            const count = completedSteps(d, data.steps);
            const lesson = lessons[d.id]!;
            return (
              <Tap
                key={d.id}
                style={[
                  styles.row,
                  {
                    gap: 12,
                    paddingVertical: 12,
                    borderBottomColor: c.stroke,
                    borderBottomWidth: 1,
                  },
                ]}
                onPress={() => setOpened(d)}
              >
                <Image
                  accessible={false}
                  source={lesson.photo}
                  style={{ width: 68, height: 50, borderRadius: 10 }}
                />
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt variant="strong">{d.name}</Txt>
                  <Txt variant="caption" color={c.secondary}>
                    {lesson.category} · {d.minutes} min
                  </Txt>
                </View>
                {count === d.steps.length ? (
                  <CircleCheck accessibilityLabel="Complete" size={21} color={c.mint} />
                ) : (
                  <Txt variant="caption" color={c.secondary}>
                    {count}/{d.steps.length}
                  </Txt>
                )}
                <ChevronRight size={16} color={c.secondary} />
              </Tap>
            );
          })}
      </View>
      {done === total && (
        <Button label="Start a new session" onPress={() => update((d) => ({ ...d, steps: [] }))} />
      )}
      <Txt variant="caption" color={c.secondary}>
        Video lessons and swing analysis are planned for a future release.
      </Txt>
      {opened && (
        <DrillSheet opened={opened} close={() => setOpened(null)} doneLabel="Back to practice" />
      )}
    </Screen>
  );
}

export function DrillSheet({
  opened,
  close,
  doneLabel = 'Done',
}: {
  opened: Drill;
  close: () => void;
  doneLabel?: string;
}) {
  const { data, update } = useGame();
  return (
    <Sheet title={opened.name} close={close}>
      <Txt color={c.secondary}>{opened.goal}</Txt>
      <Txt variant="label" color={c.lightGold}>
        {completedSteps(opened, data.steps)} OF {opened.steps.length} STEPS · {opened.minutes} MIN
      </Txt>
      {opened.steps.map((step, i) => {
        const checked = data.steps.includes(opened.id + i);
        const Icon = checked ? CircleCheck : Circle;
        return (
          <Tap
            key={step}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            style={[styles.row, { gap: 12 }]}
            onPress={() => {
              const date = new Date().toISOString();
              update((d) => markStep(d, opened, i, date));
            }}
          >
            <Icon size={22} color={checked ? c.mint : c.secondary} />
            <Txt color={checked ? c.mint : c.pearl} style={{ flex: 1 }}>
              {step}
            </Txt>
          </Tap>
        );
      })}
      <Button label={doneLabel} onPress={close} />
    </Sheet>
  );
}
