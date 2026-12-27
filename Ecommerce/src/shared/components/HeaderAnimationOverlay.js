import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, StyleSheet, View } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  HEADER_SVG_SHAPES,
  SVG_CENTER,
  THEME_CONFIGS,
  buildThemeParticles,
} from './headerAnimationThemes';
import LottieSceneLayer, { LOTTIE_SOURCES } from './LottieSceneLayer';

const DOUBLE = 2;
const HALF = 0.5;
const QUARTER = 0.25;
const THREE_QUARTERS = 0.75;
const CORE_RATIO = 0.52;
const STREAK_WIDTH_RATIO = 0.11;
const STREAK_MIN_WIDTH = 1.4;
const SLANT_PAD = 64;

const SVG_SIZE = 24;
const SVG_VIEWBOX = `0 0 ${SVG_SIZE} ${SVG_SIZE}`;
const CRYSTAL_STROKE_WIDTH = 0.9;
const AURA_RADIUS = 9.5;

const isForegroundAppState = state => state !== 'background' && state !== 'inactive';

const ParticleGraphic = React.memo(({ particle, width, height }) => {
  const { kind, shape, size, opacity, angle, color, xRatio, yRatio } = particle;
  const isStreak = kind === 'streak';
  const isSvg = kind === 'svg' && Boolean(HEADER_SVG_SHAPES[shape]);

  const positionStyle = useMemo(() => {
    const base = { left: xRatio * width, top: yRatio * height, opacity };
    if (isStreak) {
      const streakWidth = Math.max(STREAK_MIN_WIDTH, size * STREAK_WIDTH_RATIO);
      return {
        ...base,
        width: streakWidth,
        height: size,
        borderRadius: streakWidth * HALF,
        backgroundColor: color.fill,
      };
    }
    if (isSvg) {
      return { ...base, width: size, height: size, transform: [{ rotate: `${angle}deg` }] };
    }
    return {
      ...base,
      width: size,
      height: size,
      borderRadius: size * HALF,
      backgroundColor: color.halo,
    };
  }, [xRatio, yRatio, width, height, opacity, isStreak, isSvg, size, angle, color]);

  const coreStyle = useMemo(
    () => ({
      width: size * CORE_RATIO,
      height: size * CORE_RATIO,
      borderRadius: size * CORE_RATIO * HALF,
      backgroundColor: color.fill,
    }),
    [size, color.fill],
  );

  if (isStreak) {
    return <View pointerEvents="none" style={[styles.particle, positionStyle]} />;
  }

  if (isSvg) {
    const spec = HEADER_SVG_SHAPES[shape];
    return (
      <View pointerEvents="none" style={[styles.particle, positionStyle]}>
        <Svg width={size} height={size} viewBox={SVG_VIEWBOX} pointerEvents="none">
          <Circle cx={SVG_CENTER} cy={SVG_CENTER} r={AURA_RADIUS} fill={color.halo} />
          <Path
            d={spec.d}
            stroke={spec.mode === 'stroke' ? color.fill : 'none'}
            strokeWidth={spec.mode === 'stroke' ? CRYSTAL_STROKE_WIDTH : 0}
            strokeLinecap="round"
            fill={spec.mode === 'fill' ? color.fill : 'none'}
          />
        </Svg>
      </View>
    );
  }

  return (
    <View pointerEvents="none" style={[styles.particle, styles.bokehHalo, positionStyle]}>
      <View style={coreStyle} />
    </View>
  );
});

const AnimationLayer = React.memo(({ spec, particles, width, height, direction, slantDeg, active }) => {
  const progress = useRef(new Animated.Value(0)).current;
  const isSlanted = direction === 'slant' && spec.kind === 'streak';
  const tileWidth = isSlanted ? width + SLANT_PAD * DOUBLE : width;
  const tileHeight = isSlanted ? height + SLANT_PAD : height;

  useEffect(() => {
    if (!active || width <= 0 || height <= 0) {
      return undefined;
    }

    progress.setValue(0);
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: spec.duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [active, width, height, progress, spec.duration]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: direction === 'up' ? [0, -tileHeight] : [-tileHeight, 0],
  });
  const translateX = progress.interpolate({
    inputRange: [0, QUARTER, HALF, THREE_QUARTERS, 1],
    outputRange: [0, spec.swayAmp, 0, -spec.swayAmp, 0],
  });

  const tileStyle = useMemo(() => ({ width: tileWidth, height: tileHeight }), [tileWidth, tileHeight]);
  const sheetStyle = useMemo(() => {
    const transform = isSlanted
      ? [{ rotate: `${slantDeg}deg` }, { translateY }]
      : [{ translateX }, { translateY }];
    return [
      styles.sheet,
      isSlanted && styles.slantedOffset,
      { width: tileWidth, height: tileHeight * DOUBLE, transform },
    ];
  }, [isSlanted, slantDeg, tileWidth, tileHeight, translateX, translateY]);

  return (
    <Animated.View pointerEvents="none" style={sheetStyle}>
      {['a', 'b'].map(tileKey => (
        <View key={tileKey} pointerEvents="none" style={tileStyle}>
          {particles.map(particle => (
            <ParticleGraphic
              key={`${tileKey}_${particle.id}`}
              particle={particle}
              width={tileWidth}
              height={tileHeight}
            />
          ))}
        </View>
      ))}
    </Animated.View>
  );
});

/**
 * Admin-configurable header ambient animation engine.
 * Supports NONE + 7 seasonal/festival themes using 4 seamlessly tiled native Animated layers.
 */
const HeaderAnimationOverlay = ({ theme = 'NONE', enabled = true, count, style }) => {
  const navigation = useContext(NavigationContext);
  const [isFocused, setIsFocused] = useState(() => (navigation ? navigation.isFocused() : true));
  const [isAppActive, setIsAppActive] = useState(() => isForegroundAppState(AppState.currentState));
  const [reduceMotion, setReduceMotion] = useState(false);
  const [bounds, setBounds] = useState({ width: 0, height: 0 });

  const config = THEME_CONFIGS[theme] ?? null;

  const layerBuckets = useMemo(() => {
    if (!config) {
      return [];
    }
    const all = buildThemeParticles(theme, count);
    return config.layers.map((_, idx) => all.filter(item => item.layerIndex === idx));
  }, [config, theme, count]);

  useEffect(() => {
    if (!navigation) {
      return undefined;
    }
    setIsFocused(navigation.isFocused());
    const unsubFocus = navigation.addListener('focus', () => setIsFocused(true));
    const unsubBlur = navigation.addListener('blur', () => setIsFocused(false));
    return () => {
      unsubFocus();
      unsubBlur();
    };
  }, [navigation]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', nextState => {
      setIsAppActive(isForegroundAppState(nextState));
    });
    return () => sub?.remove?.();
  }, []);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (mounted) {
          setReduceMotion(Boolean(value));
        }
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      setReduceMotion(Boolean(value));
    });
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);

  const handleLayout = useCallback(event => {
    const { width, height } = event.nativeEvent.layout;
    setBounds(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
  }, []);

  if (!enabled || reduceMotion || !config) {
    return null;
  }

  const shouldAnimate = isFocused && isAppActive;
  const ready = bounds.width > 0 && bounds.height > 0;

  return (
    <View pointerEvents="none" onLayout={handleLayout} style={[styles.container, style]}>
      {ready && LOTTIE_SOURCES[theme] ? (
        <LottieSceneLayer theme={theme} width={bounds.width} height={bounds.height} active={shouldAnimate} />
      ) : null}
      {ready
        ? layerBuckets.map((particles, layerIndex) => (
            <AnimationLayer
              key={`${theme}_${layerIndex}`}
              spec={config.layers[layerIndex]}
              particles={particles}
              width={bounds.width}
              height={bounds.height}
              direction={config.direction}
              slantDeg={config.slantDeg}
              active={shouldAnimate}
            />
          ))
        : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  sheet: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  slantedOffset: {
    top: -SLANT_PAD * HALF,
    left: -SLANT_PAD,
  },
  particle: {
    position: 'absolute',
  },
  bokehHalo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default React.memo(HeaderAnimationOverlay);
