import { Redirect, router } from 'expo-router';
import { useDraft, KeyboardDone } from '@/ui/useDraft';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useAccount } from '../account/AccountProvider';
import { useGame } from '@/services/GameProvider';
import { Button, Screen, Tap, Txt, styles } from '@/ui/components';
import { Circle, CircleCheck } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import { courseFor } from '../play/golf';
import { cards, selectCard } from '../play/yardages';
import { TeePicker } from '../play/YardageGuide';
import { mapHoles } from '../terrain/land';
import { CoursePortrait } from '../terrain/OverheadPhoto';
import { type GolferProfile, handicapLabel, nameLimit, readHandicap, validName } from './profile';

export default function ProfileEditor() {
  const { profile, anonymous, commit } = useGame();
  const { member } = useAccount();
  if (anonymous) return <Redirect href="/account" />;
  return (
    <ProfileForm
      profile={profile}
      signedIn={!!member}
      saveProfile={(value) => commit((d) => ({ ...d, profile: value }))}
    />
  );
}

// The preview supplies its own draft and never receives the live repository.
export function ProfileForm({
  profile,
  signedIn,
  saveProfile,
  preview,
}: {
  profile?: GolferProfile;
  signedIn?: boolean;
  saveProfile: (value: GolferProfile) => Promise<boolean>;
  preview?: { back: () => void; done: () => void };
}) {
  const [name, setName] = useState(profile?.name ?? '');
  const [home, setHome] = useState(profile?.home);
  const [preferences, showPreferences] = useState(false);
  const [input, setInput] = useState(
    profile?.handicap === undefined ? '' : handicapLabel(profile.handicap),
  );
  const handicap = readHandicap(input);
  const valid = validName(name.trim()) && handicap !== null;
  const editor = useDraft(
    name !== (profile?.name ?? '') ||
      home?.version !== profile?.home?.version ||
      home?.tee !== profile?.home?.tee ||
      input !== (profile?.handicap === undefined ? '' : handicapLabel(profile.handicap)),
  );

  function save() {
    if (!valid || handicap === null) return;
    void editor.submit(
      () => saveProfile({ name: name.trim(), home, handicap }),
      preview?.done ?? (() => (router.canGoBack() ? router.back() : router.replace('/profile'))),
    );
  }

  return (
    <Screen
      back={preview?.back ?? true}
      title={profile ? 'Edit profile' : 'Set up profile'}
      compactTitle="Profile"
      subtitle={
        preview
          ? 'Preview only · Changes disappear when you exit.'
          : signedIn
            ? 'Your account profile'
            : 'Saved on this device · No sign-in needed'
      }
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
            : 'Stats calculates a separate estimate from your rounds.'}
        </Txt>
      </View>
      {profile && (
        <View style={styles.group}>
          <Tap
            style={styles.between}
            accessibilityState={{ expanded: preferences }}
            onPress={() => showPreferences(!preferences)}
          >
            <Txt variant="strong" style={{ flex: 1 }}>
              Round defaults
            </Txt>
            <Txt variant="caption" color={c.lightGold} style={{ flexShrink: 1 }}>
              {preferences
                ? 'Hide'
                : home
                  ? courseFor(home).name + ' · ' + home.tee
                  : 'Choose in Play'}
            </Txt>
          </Tap>
          {preferences && (
            <>
              <Txt variant="caption" color={c.secondary}>
                Optional starting course and tees for Play.
              </Txt>
              {home && (
                <Button secondary label="Clear defaults" onPress={() => setHome(undefined)} />
              )}
              {cards.map((card) => {
                const course = courseFor(card);
                const selected = card.version === home?.version;
                const Icon = selected ? CircleCheck : Circle;
                return (
                  <Tap
                    key={card.version}
                    accessibilityLabel={course.fullName}
                    accessibilityState={{ selected }}
                    style={[styles.row, { gap: space.md }]}
                    onPress={() => setHome(selectCard(card, home?.tee))}
                  >
                    <View style={{ width: 54, height: 44, overflow: 'hidden' }}>
                      <CoursePortrait thumbnail hole={mapHoles(card)[0]!} />
                    </View>
                    <Txt
                      variant="strong"
                      color={selected ? c.lightGold : c.pearl}
                      style={{ flex: 1 }}
                    >
                      {course.name}
                    </Txt>
                    <Icon size={20} color={selected ? c.gold : c.secondary} />
                  </Tap>
                );
              })}
              {home && <TeePicker card={home} select={setHome} />}
            </>
          )}
        </View>
      )}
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
});
