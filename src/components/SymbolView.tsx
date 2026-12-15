import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SYMBOL_IMAGES } from '../data/symbolImages';
import { photoUri } from '../media/photos';
import type { Concept } from '../types';

/** Picture for a button: family photo first, then the ARASAAC symbol, then the emoji. */
export function SymbolView({ concept, size }: { concept: Concept; size: number }) {
  if (concept.photo) {
    return (
      <Image
        source={{ uri: photoUri(concept.photo) }}
        style={[styles.photo, { width: size, height: size }]}
        accessibilityIgnoresInvertColors
      />
    );
  }
  const bundled = concept.symbol ? SYMBOL_IMAGES[concept.symbol] : undefined;
  if (bundled) {
    return <Image source={bundled} style={{ width: size, height: size }} resizeMode="contain" />;
  }
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.7, lineHeight: size * 0.9 }} allowFontScaling={false}>
        {concept.emoji || '⬜'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { borderRadius: 8 },
});
