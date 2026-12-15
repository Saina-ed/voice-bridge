import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LANGUAGES, LANG_ORDER, type LangCode } from '../i18n/languages';
import { COLORS } from './theme';

/** One tap switches every button, the voice and the grammar. Nothing moves. */
export function LanguageSwitch({
  value,
  onChange,
}: {
  value: LangCode;
  onChange: (lang: LangCode) => void;
}) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup">
      {LANG_ORDER.map((code) => {
        const active = code === value;
        return (
          <Pressable
            key={code}
            onPress={() => onChange(code)}
            style={[styles.pill, active && styles.active]}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={LANGUAGES[code].nativeName}
          >
            <Text style={[styles.text, active && styles.activeText]}>{LANGUAGES[code].shortLabel}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // Always left-to-right so the switch itself never moves either.
  wrap: { flexDirection: 'row', backgroundColor: '#E5E0D5', borderRadius: 20, padding: 3 },
  pill: { minWidth: 48, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 17, alignItems: 'center' },
  active: { backgroundColor: COLORS.primary },
  text: { fontSize: 18, fontWeight: '700', color: COLORS.ink },
  activeText: { color: COLORS.primaryInk },
});
