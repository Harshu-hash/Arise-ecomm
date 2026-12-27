import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import LottieView from 'lottie-react-native';

const LOTTIE_SOURCES = {
  DIWALI: require('../../assets/animations/diwaliFireworks.json'),
  HOLI: require('../../assets/animations/holiSplash.json'),
  SPRING: require('../../assets/animations/springBlossom.json'),
  AUTUMN: require('../../assets/animations/autumnLeaves.json'),
  FESTIVE: require('../../assets/animations/festiveConfetti.json'),
  MONSOON: require('../../assets/animations/monsoonRain.json'),
};

/**
 * Shared hardware-accelerated Lottie scene layer for rich multi-effect themes (DIWALI, HOLI, SPRING, AUTUMN, FESTIVE, MONSOON).
 * Runs in a single native LottieView with zero per-frame JS or RN Animated overhead.
 */
const LottieSceneLayer = ({ theme, width, height, active }) => {
  const lottieRef = useRef(null);
  const startedSourceRef = useRef(null);
  const prevActiveRef = useRef(active);
  const source = LOTTIE_SOURCES[theme];

  useEffect(() => {
    const view = lottieRef.current;
    if (!source || !view || width <= 0 || height <= 0) {
      return undefined;
    }

    const isNewSource = startedSourceRef.current !== source;
    if (isNewSource) {
      prevActiveRef.current = active;
      if (active) {
        startedSourceRef.current = source;
        view.play();
      }
      return undefined;
    }

    if (prevActiveRef.current === active) {
      return undefined;
    }
    prevActiveRef.current = active;

    if (active) {
      if (typeof view.resume === 'function') {
        view.resume();
      } else {
        view.play();
      }
    } else {
      view.pause();
    }
    return undefined;
  }, [source, active, width, height]);

  if (!source) {
    return null;
  }

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LottieView
        ref={lottieRef}
        source={source}
        autoPlay={false}
        loop
        resizeMode="cover"
        renderMode="AUTOMATIC"
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
};

export { LOTTIE_SOURCES };
export default React.memo(LottieSceneLayer);
