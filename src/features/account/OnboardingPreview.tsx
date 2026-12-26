import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Screen, Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { ChevronRight } from '@/ui/icons';
import { ProfileForm } from '../profile/ProfileEditor';
import { type GolferProfile, handicapLabel } from '../profile/profile';
import { BagForm } from '../play/BagEditor';
import { type Club, starterBag } from '../play/bag';
import { AccountPreview } from './AccountScreen';
import { WelcomeView, type WelcomePath } from './Welcome';

// These paths identify the choices on Welcome. They must never be passed to
// the router here. A single mounted preview owns all drafts and navigation.
export function OnboardingPreview() {
  const [page, show] = useState<WelcomePath | 'welcome'>('welcome');
  const [previous, remember] = useState<'welcome' | '/'>('welcome');
  const [profile, setProfile] = useState<GolferProfile>();
  const [bag, setBag] = useState<Club[]>();
  function exit() {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  }
  function open(path: WelcomePath) {
    remember(page === '/' ? '/' : 'welcome');
    show(path);
  }
  function replay() {
    setProfile(undefined);
    setBag(undefined);
    show('welcome');
  }
  const finish = () => show('/');
  const back = () => show(previous);
  const editor = { back, done: finish };
  const clubCount = (bag ?? starterBag).length;
  switch (page) {
    case 'welcome':
      return <WelcomeView open={open} exitPreview={exit} />;
    case '/account':
      return <AccountPreview back={back} guest={finish} />;
    case '/edit-profile':
      return (
        <ProfileForm
          profile={profile}
          preview={editor}
          saveProfile={async (value) => {
            setProfile(value);
            return true;
          }}
        />
      );
    case '/bag':
      return (
        <BagForm
          saved={bag}
          preview={editor}
          saveBag={async (value) => {
            setBag(value);
            return true;
          }}
        />
      );
    case '/':
      return (
        <Screen
          title="Preview complete"
          compactTitle="Preview complete"
          demo={false}
          back={() => show('welcome')}
        >
          <Txt>Guests can scout courses. Sign in to start a round or save personal details.</Txt>
          <Txt color={c.secondary}>
            These details stay in the preview. Start over or exit to clear them.
          </Txt>
          <View style={styles.group}>
            <Tap style={styles.between} onPress={() => open('/edit-profile')}>
              <View style={{ flex: 1 }}>
                <Txt variant="strong">{profile?.name ?? 'Set up profile'}</Txt>
                {profile?.handicap !== undefined && (
                  <Txt color={c.secondary}>Handicap · {handicapLabel(profile.handicap)}</Txt>
                )}
              </View>
              <ChevronRight size={18} color={c.gold} />
            </Tap>
            <View style={styles.line} />
            <Tap style={styles.between} onPress={() => open('/bag')}>
              <View style={{ flex: 1 }}>
                <Txt variant="strong">Review your bag</Txt>
                <Txt color={c.secondary}>{clubCount === 1 ? '1 club' : clubCount + ' clubs'}</Txt>
              </View>
              <ChevronRight size={18} color={c.gold} />
            </Tap>
          </View>
          <Button label="Exit preview" onPress={exit} />
          <Button secondary label="Start over" onPress={replay} />
        </Screen>
      );
  }
}
