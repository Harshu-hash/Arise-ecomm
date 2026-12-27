import React from 'react';
import { StyleSheet, View } from 'react-native';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

const HAS_LIQUID_GLASS = isLiquidGlassAvailable();

/**
 * Non-interactive frosted glass backdrop for pill containers (e.g. header search bars).
 * Uses native Liquid Glass on iOS 26+ and a layered translucent frost sheen elsewhere.
 */
const GlassBackdrop = ({ tint = 'light' }) => {
  if (HAS_LIQUID_GLASS) {
    return (
      <GlassView pointerEvents="none" style={StyleSheet.absoluteFill} glassEffectStyle="regular" />
    );
  }

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        tint === 'dark' ? styles.darkFrost : styles.lightFrost,
      ]}
    >
      <View style={styles.topSheen} />
    </View>
  );
};

const styles = StyleSheet.create({
  lightFrost: {
    backgroundColor: 'rgba(255, 255, 255, 0.46)',
  },
  darkFrost: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  topSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
  },
});

export default React.memo(GlassBackdrop);
