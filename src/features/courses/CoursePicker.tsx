import { Preview } from './Preview';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Linking,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { locateForCourses } from '@/services/nearby';
import { Sheet } from '@/ui/Sheet';
import { Button, Tap, Txt, styles } from '@/ui/components';
import { Check, ChevronRight, Flag, LocateFixed, MapPin, Search } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import type { Card } from '../play/yardages';
import { findCourses, type Coordinates, type Site } from './catalog';

function open(url: string) {
  void Linking.openURL(url).catch(() => Alert.alert('Link unavailable'));
}
export function CoursePicker({
  card,
  select,
  close,
  scoutOnly,
  initialPreview,
}: {
  card: Card;
  select: (card: Card) => void;
  close: () => void;
  scoutOnly: boolean;
  initialPreview?: Site;
}) {
  const [query, search] = useState('');
  const [origin, setOrigin] = useState<Coordinates>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [limit, setLimit] = useState(18);
  const [preview, show] = useState<Site | undefined>(initialPreview);
  const list = useRef<ScrollViewInstance>(null);
  function firstResult() {
    list.current?.scrollTo({ y: 0, animated: false });
  }
  async function nearby() {
    Keyboard.dismiss();
    firstResult();
    if (origin) {
      setOrigin(undefined);
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const result = await locateForCourses();
      if (result) setOrigin(result);
      else setMessage('Location is off. Search by course or city.');
    } catch {
      setMessage('Location unavailable. Search by course or city.');
    } finally {
      setBusy(false);
    }
  }
  const results = findCourses(query, origin);
  return (
    <Sheet
      title={preview ? 'Course preview' : scoutOnly ? 'Scout courses' : 'Choose course'}
      close={() => {
        Keyboard.dismiss();
        close();
      }}
      scrollRef={list}
      scrollKey={preview?.id}
      fixedHeader={
        !preview && (
          <View style={[styles.row, { paddingTop: space.xs, paddingBottom: space.md }]}>
            <View style={[styles.row, s.search]}>
              <Search size={17} color={c.secondary} />
              <TextInput
                value={query}
                placeholder="Course or city"
                placeholderTextColor={c.secondary}
                accessibilityLabel="Search courses"
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                keyboardAppearance="dark"
                onSubmitEditing={Keyboard.dismiss}
                clearButtonMode="while-editing"
                onChangeText={(v) => {
                  search(v);
                  setLimit(18);
                  firstResult();
                }}
                style={{
                  flex: 1,
                  minWidth: 0,
                  width: 0,
                  fontSize: 16,
                  color: c.pearl,
                  minHeight: 46,
                }}
              />
            </View>
            <Tap
              accessibilityLabel="Near me"
              accessibilityState={{ selected: !!origin, disabled: busy }}
              disabled={busy}
              style={[styles.row, s.locate, origin && { backgroundColor: c.gold }]}
              onPress={() => void nearby()}
            >
              {busy ? (
                <ActivityIndicator color={c.gold} />
              ) : (
                <LocateFixed size={18} color={origin ? c.navy : c.lightGold} />
              )}
              <Txt variant="caption" color={origin ? c.navy : c.lightGold}>
                Near me
              </Txt>
            </Tap>
          </View>
        )
      }
    >
      {preview ? (
        <Preview
          open={open}
          site={preview}
          back={() => show(undefined)}
          scout={(index) => {
            close();
            router.push({
              pathname: '/scout',
              params: { preview: String(preview.id), hole: String(index) },
            });
          }}
        />
      ) : (
        <>
          {!!message && (
            <Txt accessibilityLiveRegion="polite" variant="caption" color={c.lightGold}>
              {message}
            </Txt>
          )}
          <Txt variant="caption" color={c.secondary}>
            Nebraska · {results.length} {results.length === 1 ? 'course' : 'courses'}
            {origin ? ' · Approx. distance' : ''}
          </Txt>
          <View>
            {results.slice(0, limit).map(({ site, miles }) => {
              const chosen = site.card?.version === card.version;
              const Icon = site.card ? Flag : MapPin;
              return (
                <Tap
                  key={site.id}
                  style={[styles.row, s.row]}
                  accessibilityLabel={site.name}
                  accessibilityState={{ selected: chosen }}
                  accessibilityValue={{
                    text:
                      (site.card
                        ? '18 holes'
                        : site.holes
                          ? site.holes.length + ' holes, 2D and 3D preview'
                          : '2D and 3D course overview') +
                      (miles !== undefined ? ', ' + miles.toFixed(1) + ' miles' : ''),
                  }}
                  onPress={() => {
                    Keyboard.dismiss();
                    if (site.card) select(site.card);
                    else show(site);
                  }}
                >
                  <Icon color={site.card ? c.lightGold : c.secondary} size={18} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Txt variant="strong" color={chosen ? c.lightGold : c.pearl}>
                      {site.name}
                    </Txt>
                    <Txt variant="caption" color={c.secondary}>
                      {site.city ? site.city + ' · ' : ''}
                      {site.card
                        ? scoutOnly
                          ? 'Scout · 18 holes'
                          : 'Play · 18 holes'
                        : site.holes
                          ? '2D / 3D · ' + site.holes.length + ' holes'
                          : '2D / 3D overview'}
                    </Txt>
                  </View>
                  {miles !== undefined && <Txt variant="caption">{miles.toFixed(1)} mi</Txt>}
                  {chosen ? (
                    <Check size={17} color={c.gold} />
                  ) : (
                    <ChevronRight size={16} color={c.secondary} />
                  )}
                </Tap>
              );
            })}
          </View>
          {!results.length && <Txt>No match in Nebraska.</Txt>}
          {limit < results.length && (
            <Button label="Show more" secondary onPress={() => setLimit((n) => n + 30)} />
          )}
        </>
      )}
      <Tap style={styles.row} onPress={() => open('https://www.openstreetmap.org/copyright')}>
        <Txt variant="caption" color={c.secondary}>
          © OpenStreetMap contributors · ODbL
        </Txt>
      </Tap>
    </Sheet>
  );
}
const s = StyleSheet.create({
  search: {
    backgroundColor: c.elevated,
    borderRadius: 14,
    paddingHorizontal: 11,
    minWidth: 0,
    flex: 1,
    gap: 6,
  },
  locate: {
    borderRadius: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: c.stroke,
    paddingHorizontal: 10,
  },
  row: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.stroke,
    paddingVertical: 12,
  },
});
