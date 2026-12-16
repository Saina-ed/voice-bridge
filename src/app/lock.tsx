import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../components/theme';
import { useApp } from '../state/AppContext';
import { checkPin, hashPin, newSalt } from '../state/pin';

const PIN_LENGTH = 4;
const MAX_TRIES = 5;
const LOCKOUT_SECONDS = 30;

type Mode = 'enter' | 'set' | 'confirm';

/**
 * Settings and editing sit behind a 4-digit PIN so the communicator can't
 * change the board by accident. First use asks the adult to choose a PIN.
 */
export default function LockScreen() {
  const { settings, strings, updateSettings, setUnlocked, setEditMode } = useApp();
  const params = useLocalSearchParams<{ change?: string }>();
  const changing = params.change === '1';
  const [mode, setMode] = useState<Mode>(!settings.pinHash || changing ? 'set' : 'enter');
  const [digits, setDigits] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [lockLeft, setLockLeft] = useState(0);

  // After too many wrong tries, count down before allowing more.
  useEffect(() => {
    if (lockLeft <= 0) return;
    const t = setTimeout(() => setLockLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [lockLeft]);

  const locked = lockLeft > 0;

  const finish = async (pin: string) => {
    if (mode === 'enter') {
      if (await checkPin(pin, settings.pinSalt, settings.pinHash)) {
        setUnlocked(true);
        // Go straight to editing the board: that is what adults open this for most.
        setEditMode(true);
        router.back();
        return;
      }
      const n = tries + 1;
      setTries(n);
      setError(strings.wrongPin);
      if (n >= MAX_TRIES) {
        setLockLeft(LOCKOUT_SECONDS);
        setTries(0);
      }
    } else if (mode === 'set') {
      setFirstPin(pin);
      setMode('confirm');
      setError(null);
    } else {
      if (pin !== firstPin) {
        setMode('set');
        setFirstPin('');
        setError(strings.pinMismatch);
      } else {
        const salt = newSalt();
        await updateSettings({ pinSalt: salt, pinHash: await hashPin(pin, salt) });
        setUnlocked(true);
        if (!changing) setEditMode(true);
        router.back();
        return;
      }
    }
    setDigits('');
  };

  const press = (d: string) => {
    if (locked) return;
    const next = (digits + d).slice(0, PIN_LENGTH);
    setDigits(next);
    if (next.length === PIN_LENGTH) finish(next);
  };

  const prompt = mode === 'enter' ? strings.enterPin : mode === 'set' ? strings.setPin : strings.confirmPin;

  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.prompt}>{prompt}</Text>
      <View style={styles.dots}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View key={i} style={[styles.dot, i < digits.length && styles.dotFilled]} />
        ))}
      </View>
      <Text style={styles.error}>
        {locked ? `${strings.wrongPin} (${lockLeft}s)` : (error ?? ' ')}
      </Text>
      <View style={styles.pad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) =>
          k === '' ? (
            <View key={i} style={styles.key} />
          ) : (
            <Pressable
              key={i}
              style={({ pressed }) => [styles.key, styles.keyFace, pressed && { opacity: 0.6 }]}
              onPress={() => (k === '⌫' ? setDigits((d) => d.slice(0, -1)) : press(k))}
              accessibilityRole="button"
              accessibilityLabel={k === '⌫' ? strings.deleteWord : k}
            >
              <Text style={styles.keyText}>{k}</Text>
            </Pressable>
          ),
        )}
      </View>
      <Pressable onPress={() => router.back()} style={styles.cancel}>
        <Text style={styles.cancelText}>{strings.cancel}</Text>
      </Pressable>
      {mode === 'enter' ? <Text style={styles.forgot}>{strings.forgotPin}</Text> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background, padding: 24 },
  prompt: { fontSize: 20, fontWeight: '600', color: COLORS.ink, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 16, marginTop: 24 },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: COLORS.ink },
  dotFilled: { backgroundColor: COLORS.ink },
  error: { color: COLORS.danger, marginTop: 12, minHeight: 20 },
  pad: { flexDirection: 'row', flexWrap: 'wrap', width: 270, marginTop: 12, direction: 'ltr' },
  key: { width: 80, height: 70, margin: 5 },
  keyFace: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  keyText: { fontSize: 28, fontWeight: '600', color: COLORS.ink },
  cancel: { marginTop: 16, padding: 10 },
  cancelText: { color: COLORS.primary, fontSize: 17, fontWeight: '600' },
  forgot: { color: COLORS.muted, fontSize: 13, textAlign: 'center', marginTop: 12, maxWidth: 320 },
});
