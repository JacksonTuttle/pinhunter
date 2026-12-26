import { TextInput, View, type TextInputProps } from 'react-native';
import { colors as c, type as typography } from './theme';
import { Txt } from './components';

export function EntryField({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ flexGrow: 1, flexShrink: 1, gap: 5 }}>
      <Txt variant="caption" color={c.secondary}>
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.secondary}
        autoCorrect={false}
        {...props}
        style={[
          typography.body,
          {
            color: c.pearl,
            backgroundColor: c.elevated,
            paddingHorizontal: 12,
            minHeight: 46,
            borderRadius: 10,
          },
          props.multiline && { textAlignVertical: 'top', paddingVertical: 10, minHeight: 95 },
          props.style,
        ]}
      />
    </View>
  );
}
