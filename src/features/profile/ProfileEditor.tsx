import { router } from 'expo-router';
import { useDraft, KeyboardDone } from '@/ui/useDraft';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useGame } from '@/services/GameProvider';
import { Button, Screen, Tap, Txt, styles } from '@/ui/components';
import { Circle, CircleCheck } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { courseFor } from '../play/golf';
import { cards, defaultCard, selectCard } from '../play/yardages';
import { TeePicker } from '../play/YardageGuide';
import { mapHoles } from '../terrain/land';
import { CoursePortrait } from '../terrain/OverheadPhoto';
import { handicapLabel, nameLimit, readHandicap, validName } from './profile';

export default function ProfileEditor() {
  const {
    data: { profile },
    commit,
  } = useGame();
  const [name, setName] = useState(profile?.name ?? '');
  const [home, setHome] = useState(profile?.home ?? defaultCard);
  const [input, setInput] = useState(
    profile?.handicap === undefined ? '' : handicapLabel(profile.handicap),
  );
  const handicap = readHandicap(input);
  const valid = validName(name.trim()) && handicap !== null;
  const editor = useDraft(
    name !== (profile?.name ?? '') ||
      home.version !== (profile?.home ?? defaultCard).version ||
      home.tee !== (profile?.home ?? defaultCard).tee ||
      input !== (profile?.handicap === undefined ? '' : handicapLabel(profile.handicap)),
  );

  function save() {
    if (!valid || handicap === null) return;
    void editor.submit(
      () => commit((d) => ({ ...d, profile: { name: name.trim(), home, handicap } })),
      () => (router.canGoBack() ? router.back() : router.replace('/profile')),
    );
  }

  return (
    <Screen
      back
      title={profile ? 'Edit profile' : 'Set up profile'}
      compactTitle="Profile"
      subtitle="Saved on this device"
      demo={false}
    >
      <KeyboardDone id="profile-done" />
      <View style={{ gap: 8 }}>
        <Txt variant="strong">Display name</Txt>
        <TextInput
          accessibilityLabel="Display name"
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={nameLimit}
          onChangeText={setName}
          placeholder="First name or nickname"
          placeholderTextColor={c.secondary}
          style={s.input}
          value={name}
        />
        {!!name && !validName(name.trim()) && (
          <Txt variant="caption" color={c.lightGold}>
            Enter a display name.
          </Txt>
        )}
      </View>
      <View style={{ gap: 8 }}>
        <Txt variant="strong">Home course</Txt>
        {cards.map((card) => {
          const course = courseFor(card);
          const selected = card.version === home.version;
          const Icon = selected ? CircleCheck : Circle;
          return (
            <Tap
              key={card.version}
              accessibilityLabel={course.fullName}
              accessibilityState={{ selected }}
              style={[styles.row, s.course, selected && { borderColor: c.gold }]}
              onPress={() => setHome(selectCard(card, home.tee))}
            >
              <View style={{ width: 54, height: 44, borderRadius: 6, overflow: 'hidden' }}>
                <CoursePortrait thumbnail hole={mapHoles(card)[0]!} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="strong" color={selected ? c.lightGold : c.pearl}>
                  {course.name}
                </Txt>
                <Txt variant="caption" color={c.secondary}>
                  {course.location}
                </Txt>
              </View>
              <Icon size={20} color={selected ? c.gold : c.secondary} />
            </Tap>
          );
        })}
      </View>
      <View style={{ gap: 8 }}>
        <Txt variant="strong">Preferred tees</Txt>
        <TeePicker card={home} select={setHome} />
        <Txt variant="caption" color={c.secondary}>
          You can change the course and tees before each round.
        </Txt>
      </View>
      <View style={{ gap: 8 }}>
        <Txt variant="strong">Handicap · Optional</Txt>
        <TextInput
          accessibilityLabel="Handicap"
          keyboardType="numbers-and-punctuation"
          inputAccessoryViewID="profile-done"
          autoCorrect={false}
          onChangeText={setInput}
          placeholder="Leave blank if unknown"
          placeholderTextColor={c.secondary}
          style={s.input}
          value={input}
        />
        <Txt
          accessibilityLiveRegion="polite"
          variant="caption"
          color={handicap === null ? c.lightGold : c.secondary}
        >
          {handicap === null
            ? 'Enter 0 to 54 or a plus handicap up to +9.9, with at most one decimal.'
            : 'Enter your own value. It stays fixed until you edit it.'}
        </Txt>
      </View>
      {editor.footer}
      <Button
        label={editor.busy ? 'Saving…' : 'Save profile'}
        onPress={save}
        disabled={!valid || editor.busy}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  input: {
    minHeight: 49,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: c.elevated,
    fontSize: 16,
    fontFamily: 'Medium',
    color: c.pearl,
  },
  course: {
    backgroundColor: c.slate,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    padding: 8,
    paddingRight: 14,
    gap: 12,
  },
});
