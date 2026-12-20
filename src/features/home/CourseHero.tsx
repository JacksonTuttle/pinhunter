import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGame } from '@/services/GameProvider';
import { Brand } from '@/ui/Brand';
import { Gold, Tap, Txt, styles } from '@/ui/components';
import { ArrowRight, LocateFixed, UserRound } from '@/ui/icons';
import { photos } from '@/ui/photos';
import { colors as c, space } from '@/ui/theme';
import { defaultCard, layout, selectCard, type Card } from '../play/yardages';
import { CoursePicker } from '../courses/CoursePicker';
import type { Site } from '../courses/catalog';
import { previewMaps } from '../courses/previewMaps';
import { useNearestCourse } from './useNearestCourse';
import { CoursePortrait } from '../terrain/OverheadPhoto';
import { mapHoles } from '../terrain/land';
import { courseFor } from '../play/golf';

export function CourseHero() {
  const {
    data: { active, profile },
  } = useGame();
  const { top } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { state, refresh } = useNearestCourse(!active);
  const [picker, setPicker] = useState<Site | null>();
  const nearest = !active && state.status === 'ready' ? state.result : undefined;
  const preview = nearest && !nearest.site.card ? nearest.site : undefined;
  const home = profile?.home ?? defaultCard;
  const card = active
    ? active.card
    : nearest?.site.card
      ? selectCard(nearest.site.card, home.tee)
      : home;
  const course = courseFor(card);
  const count = active?.length ?? 18;
  const name = preview?.name ?? course.name;
  function setup(choice: Card) {
    setPicker(undefined);
    router.navigate({ pathname: '/play', params: { fromHome: choice.version } });
  }
  const finding = state.status === 'loading';
  const locationLabel = nearest
    ? (nearest.miles > 50 ? 'Closest in Nebraska' : 'Closest course') +
      (nearest.miles < 0.05 ? ' · Under 0.1 mi' : ' · ≈ ' + nearest.miles.toFixed(1) + ' mi')
    : finding
      ? 'Finding nearest course…'
      : state.status === 'denied'
        ? 'Location off · Try again'
        : state.status === 'unavailable'
          ? 'Location unavailable · Retry'
          : 'Find nearest course';
  return (
    <View>
      <View style={{ backgroundColor: c.navy }}>
        {preview ? (
          <Image
            source={previewMaps[preview.id]!.photo}
            resizeMode="cover"
            accessible={false}
            style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          />
        ) : active || nearest || card?.version !== defaultCard.version ? (
          <CoursePortrait hole={mapHoles(card)[active?.index ?? 0]!} />
        ) : (
          <Image
            source={photos.home}
            resizeMode="cover"
            accessible={false}
            style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          />
        )}
        <LinearGradient
          style={StyleSheet.absoluteFill}
          colors={['#040C15EA', '#040C1577', '#040C1500', '#04101B12', '#08131DC4', c.navy]}
          locations={[0, 0.18, 0.34, 0.45, 0.73, 1]}
        />
        <View
          style={{
            paddingHorizontal: space.gutter,
            paddingTop: Math.max(top, 14),
            paddingBottom: 14,
          }}
        >
          <View style={styles.between}>
            <Brand />
            <Tap
              accessibilityLabel="Golfer profile"
              onPress={() => router.push('/profile')}
              style={{ alignItems: 'center', justifyContent: 'center' }}
            >
              <View style={s.avatar}>
                {profile ? (
                  <Txt color={c.lightGold} variant="strong" maxFontSizeMultiplier={1.25}>
                    {Array.from(profile.name)[0]?.toUpperCase()}
                  </Txt>
                ) : (
                  <UserRound size={19} color={c.lightGold} />
                )}
              </View>
            </Tap>
          </View>
          <View style={{ height: Math.min(width * 0.41, height * 0.205, 200) - 28 }} />
          {active ? (
            <View style={[styles.row, { minHeight: 44 }]}>
              <View style={{ width: 22, height: 1, backgroundColor: c.gold }} />
              <Txt variant="label" color={c.lightGold} style={s.label}>
                IN PROGRESS
              </Txt>
            </View>
          ) : (
            <Tap
              style={[styles.row, { alignSelf: 'flex-start', gap: space.sm }]}
              accessibilityLabel={nearest ? locationLabel + '. Refresh location' : locationLabel}
              accessibilityState={{ busy: finding }}
              disabled={finding}
              onPress={refresh}
            >
              <LocateFixed size={16} color={c.lightGold} />
              <Txt
                variant="caption"
                accessibilityLiveRegion="polite"
                color={c.lightGold}
                style={{ flexShrink: 1 }}
              >
                {locationLabel}
              </Txt>
            </Tap>
          )}
          <Txt
            variant="hero"
            accessibilityRole="header"
            style={{
              marginTop: -2,
              marginBottom: 5,
              fontSize: preview
                ? 32
                : name.length > 12
                  ? Math.min(44, (width - 2 * space.gutter) / 7.7)
                  : 44,
            }}
            adjustsFontSizeToFit
            numberOfLines={preview ? 3 : 1}
          >
            {name}
          </Txt>
          <Txt variant="caption" style={{ fontSize: width < 360 ? 12.5 : 14, fontFamily: 'Body' }}>
            {preview
              ? (preview.city ? preview.city + ', NE' : 'Nebraska') + ' · Preview only'
              : course.location + ' · ' + count + ' holes · Par ' + layout(count, card).par}
            {!preview && card && (active || profile || nearest)
              ? ' · ' + card.tee + '\u00a0tees'
              : ''}
          </Txt>
        </View>
      </View>
      <Tap
        style={s.action}
        onPress={() => {
          if (active) router.push('/active-round');
          else if (preview) setPicker(preview);
          else setup(card ?? home);
        }}
      >
        <Gold />
        <Txt variant="strong" color={c.navy} style={{ fontSize: 16, flex: 1 }}>
          {active
            ? 'Resume round · Hole ' + (active.index + 1)
            : preview
              ? 'Preview course'
              : 'Start round'}
        </Txt>
        <View>
          <ArrowRight color={c.navy} size={22} />
        </View>
      </Tap>
      {preview && (
        <Tap
          style={{ alignItems: 'center', justifyContent: 'center' }}
          onPress={() => setPicker(null)}
        >
          <Txt color={c.lightGold}>Choose a playable course</Txt>
        </Tap>
      )}
      {picker !== undefined && !active && (
        <CoursePicker
          card={home}
          initialPreview={picker ?? undefined}
          select={setup}
          close={() => setPicker(undefined)}
          scoutOnly={false}
        />
      )}
    </View>
  );
}
const s = StyleSheet.create({
  avatar: {
    backgroundColor: c.overlay,
    width: 36,
    height: 36,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: c.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    letterSpacing: 2.4,
    textShadowRadius: 4,
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: space.gutter,
    overflow: 'hidden',
    borderRadius: 10,
    paddingHorizontal: 20,
    minHeight: 49,
    paddingVertical: 9,
    gap: 8,
    backgroundColor: c.gold,
  },
});
