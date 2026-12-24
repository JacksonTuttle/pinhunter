import { router } from 'expo-router';
import { useDraft, KeyboardDone } from '@/ui/useDraft';
import { useRef, useState } from 'react';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';

import { useGame } from '@/services/GameProvider';
import { Button, Screen, Tap, Txt, styles } from '@/ui/components';
import { ChevronDown, Plus, RotateCcw } from '@/ui/icons';
import { Sheet } from '@/ui/Sheet';
import { colors as c, radius, space, type } from '@/ui/theme';
import { starterBag, availableClubs, maxClubs, validBag, type Club } from './bag';

function draft(saved?: Club[]) {
  return (saved ?? starterBag).map(({ name, yards }, id) => ({
    name,
    yards: saved && yards !== null ? String(yards) : '',
    id,
  }));
}
type ClubDraft = ReturnType<typeof draft>[number];

export default function BagEditor() {
  const { data, commit } = useGame();
  return <BagForm saved={data.bag} saveBag={(bag) => commit((d) => ({ ...d, bag }))} />;
}

export function BagForm({
  saved,
  saveBag,
  preview,
}: {
  saved?: Club[];
  saveBag: (value: Club[] | undefined) => Promise<boolean>;
  preview?: { back: () => void; done: () => void };
}) {
  const [rows, setRows] = useState(() => draft(saved));
  const [reset, setReset] = useState(false);
  const [picker, setPicker] = useState<ClubDraft | 'new' | null>(null);
  const nextId = useRef(maxClubs);
  const clubs = rows.map(({ name, yards }) => ({ name, yards: yards ? Number(yards) : null }));
  const valid = validBag(clubs);
  const editor = useDraft(reset || JSON.stringify(rows) !== JSON.stringify(draft(saved)));
  function edit(next: ClubDraft[]) {
    setReset(false);
    setRows(next);
  }
  function choose(name: string) {
    if (picker === 'new') {
      edit([...rows, { id: nextId.current++, name, yards: '' }]);
    } else if (picker && name !== picker.name) {
      edit(rows.map((row) => (row.id === picker.id ? { ...row, name, yards: '' } : row)));
    }
    setPicker(null);
  }
  function save() {
    if (!valid) return;
    const bag = reset ? undefined : clubs.sort((a, b) => (b.yards ?? 0) - (a.yards ?? 0));
    void editor.submit(
      () => saveBag(bag),
      preview?.done ?? (() => (router.canGoBack() ? router.back() : router.replace('/profile'))),
    );
  }
  return (
    <Screen
      back={preview?.back ?? true}
      subtitle={preview ? 'Preview only · Changes disappear when you exit.' : undefined}
      title="Edit bag"
      compactTitle="Edit bag"
      demo={false}
    >
      <KeyboardDone id="bag-done" />
      <Txt color={c.secondary}>
        {reset
          ? 'Save to restore the original 14 clubs and clear your carry distances.'
          : 'Tap a club to swap it. Add carry distances for suggestions or leave them blank to aim manually.'}
      </Txt>
      <View>
        <View style={[styles.between, { paddingBottom: space.sm }]}>
          <Txt variant="strong">
            Clubs · {rows.length}/{maxClubs}
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            Carry (yd)
          </Txt>
        </View>
        {rows.map((row, index) => {
          const { name, yards, id } = row;
          const invalid = !!yards && (Number(yards) < 1 || Number(yards) > 500);
          return (
            <View key={id} style={s.row}>
              <Tap
                accessibilityLabel={'Change ' + name}
                accessibilityState={{ expanded: picker !== 'new' && picker?.id === id }}
                style={[styles.between, { flex: 1 }]}
                onPress={() => {
                  Keyboard.dismiss();
                  setPicker(row);
                }}
              >
                <Txt variant="strong" style={{ flexShrink: 1 }}>
                  {name}
                </Txt>
                <ChevronDown size={18} color={c.secondary} />
              </Tap>
              {name.toLowerCase() === 'putter' && !yards ? (
                <Txt color={c.secondary} style={s.carry} accessibilityLabel="No carry for putter">
                  —
                </Txt>
              ) : (
                <TextInput
                  style={[s.input, s.carry, invalid && { borderWidth: 1, borderColor: c.danger }]}
                  accessibilityLabel={name + ' carry in yards'}
                  accessibilityHint={invalid ? 'Enter 1 to 500 yards or leave blank' : 'Optional'}
                  value={yards}
                  maxLength={3}
                  keyboardType="number-pad"
                  inputAccessoryViewID="bag-done"
                  returnKeyType="done"
                  selectTextOnFocus
                  placeholder="—"
                  placeholderTextColor={c.secondary}
                  onChangeText={(value) => {
                    const next = [...rows];
                    next[index] = { ...row, yards: value.replace(/\D/g, '') };
                    edit(next);
                  }}
                />
              )}
            </View>
          );
        })}
      </View>
      <View style={[styles.between, { flexWrap: 'wrap' }]}>
        {rows.length < maxClubs && (
          <Tap
            style={styles.row}
            onPress={() => {
              Keyboard.dismiss();
              setPicker('new');
            }}
          >
            <Plus size={18} color={c.lightGold} />
            <Txt color={c.lightGold} variant="strong">
              Add club
            </Txt>
          </Tap>
        )}
        <Tap
          style={styles.row}
          accessibilityLabel="Restore starter bag"
          onPress={() => {
            setReset(true);
            setRows(draft());
          }}
        >
          <RotateCcw size={16} color={c.secondary} />
          <Txt variant="caption" color={c.secondary}>
            Reset to starter bag
          </Txt>
        </Tap>
      </View>
      {!valid && (
        <Txt accessibilityRole="alert" color={c.danger}>
          Use 1–500 yards or leave carry blank.
        </Txt>
      )}
      {editor.footer}
      <Button
        label={editor.busy ? 'Saving…' : 'Save bag'}
        disabled={!valid || editor.busy}
        onPress={save}
      />
      {picker && (
        <ClubPicker
          current={picker === 'new' ? undefined : picker.name}
          names={rows.map((row) => row.name)}
          choose={choose}
          close={() => setPicker(null)}
          remove={
            picker !== 'new' && rows.length > 1
              ? () => {
                  edit(rows.filter((row) => row.id !== picker.id));
                  setPicker(null);
                }
              : undefined
          }
        />
      )}
    </Screen>
  );
}

function ClubPicker({
  current,
  names,
  choose,
  close,
  remove,
}: {
  current?: string;
  names: string[];
  choose: (name: string) => void;
  close: () => void;
  remove?: () => void;
}) {
  const [custom, setCustom] = useState<string | null>(null);
  const name = custom?.trim() ?? '';
  const duplicate = names.some(
    (item) => item !== current && item.toLowerCase() === name.toLowerCase(),
  );
  const finish = () => {
    if (name && !duplicate) choose(name);
  };
  return (
    <Sheet
      title={current ? 'Replace ' + current : 'Add club'}
      close={close}
      footer={
        custom !== null ? undefined : (
          <View style={[styles.between, { flexWrap: 'wrap' }]}>
            <Tap style={s.action} onPress={() => setCustom(current ?? '')}>
              <Txt variant="strong" color={c.lightGold}>
                Custom name
              </Txt>
            </Tap>
            {remove && (
              <Tap accessibilityLabel={'Remove ' + current} style={s.action} onPress={remove}>
                <Txt variant="strong" color={c.danger}>
                  Remove club
                </Txt>
              </Tap>
            )}
          </View>
        )
      }
    >
      {custom !== null ? (
        <>
          <TextInput
            autoFocus
            style={s.input}
            accessibilityLabel="Club name"
            value={custom}
            maxLength={28}
            placeholder="Club name"
            autoCorrect={false}
            selectTextOnFocus
            placeholderTextColor={c.secondary}
            onChangeText={setCustom}
            onSubmitEditing={finish}
          />
          {duplicate && (
            <Txt accessibilityRole="alert" color={c.danger}>
              This club is already in your bag.
            </Txt>
          )}
          <Button label="Use club" onPress={finish} disabled={!name || duplicate} />
        </>
      ) : (
        availableClubs(names).map(({ group, names: options }) => (
          <View key={group}>
            <Txt accessibilityRole="header" variant="caption" color={c.secondary}>
              {group}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {options.map((option) => (
                <Tap
                  key={option}
                  onPress={() => choose(option)}
                  style={[s.action, { width: '50%', paddingRight: space.sm }]}
                >
                  <Txt variant="strong">{option}</Txt>
                </Tap>
              ))}
            </View>
          </View>
        ))
      )}
    </Sheet>
  );
}
const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: c.stroke,
    paddingVertical: space.xs,
  },
  action: { justifyContent: 'center', paddingVertical: space.sm },
  input: {
    ...type.strong,
    minHeight: 44,
    borderRadius: radius.small,
    paddingHorizontal: space.sm,
    paddingVertical: space.sm,
    backgroundColor: c.elevated,
    color: c.pearl,
  },
  carry: { width: 80, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
