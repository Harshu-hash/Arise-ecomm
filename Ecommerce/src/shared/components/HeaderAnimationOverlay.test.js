import React from 'react';
import { AccessibilityInfo, Animated, AppState } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import HeaderAnimationOverlay from './HeaderAnimationOverlay';
import {
  HEADER_ANIMATION_IDS,
  HEADER_SVG_SHAPES,
  THEME_CONFIGS,
  buildThemeParticles,
} from './headerAnimationThemes';

const mockLottiePlay = jest.fn();
const mockLottiePause = jest.fn();

jest.mock('lottie-react-native', () => {
  const ReactMock = require('react');
  return {
    __esModule: true,
    default: ReactMock.forwardRef((props, ref) => {
      ReactMock.useImperativeHandle(ref, () => ({
        play: mockLottiePlay,
        pause: mockLottiePause,
      }));
      return ReactMock.createElement('LottieViewMock', props);
    }),
  };
});

jest.mock('@react-navigation/native', () => {
  const ReactMock = require('react');
  return {
    NavigationContext: ReactMock.createContext(undefined),
  };
});

jest.mock('react-native-svg', () => {
  const ReactMock = require('react');
  const createMockSvgComponent = name => props => ReactMock.createElement(name, props, props.children);
  return {
    __esModule: true,
    default: createMockSvgComponent('Svg'),
    Path: createMockSvgComponent('Path'),
    Circle: createMockSvgComponent('Circle'),
  };
});

const ACTIVE_THEMES = ['WINTER', 'HOLI', 'DIWALI', 'SPRING', 'AUTUMN', 'FESTIVE', 'MONSOON'];
const LAYER_COUNT = 4;
const RENDER_COUNT = 8;
const EXPECTED_THEME_ID_COUNT = 8;
const MIN_X_RATIO = 0.04;
const MAX_X_RATIO = 0.96;
const TEST_WIDTH = 360;
const TEST_HEIGHT = 240;

const LOTTIE_THEMES = new Set(['DIWALI', 'HOLI', 'SPRING', 'AUTUMN', 'FESTIVE', 'MONSOON']);

describe('HeaderAnimationOverlay', () => {
  let loopStopSpy;
  let loopStartSpy;

  beforeEach(() => {
    loopStopSpy = jest.fn();
    loopStartSpy = jest.fn();
    mockLottiePlay.mockClear();
    mockLottiePause.mockClear();
    jest.spyOn(Animated, 'loop').mockImplementation(() => ({
      start: loopStartSpy,
      stop: loopStopSpy,
      reset: jest.fn(),
    }));
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
    jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('builds deterministic particle sets for all 7 active themes and validates SVG paths', () => {
    expect(HEADER_ANIMATION_IDS).toHaveLength(EXPECTED_THEME_ID_COUNT);
    expect(buildThemeParticles('NONE')).toEqual([]);

    Object.values(HEADER_SVG_SHAPES).forEach(shape => {
      expect(shape.d.startsWith('M')).toBe(true);
    });

    ACTIVE_THEMES.forEach(themeId => {
      const config = THEME_CONFIGS[themeId];
      const particles = buildThemeParticles(themeId);
      expect(particles).toHaveLength(config.count);
      particles.forEach(particle => {
        expect(particle.xRatio).toBeGreaterThanOrEqual(MIN_X_RATIO);
        expect(particle.xRatio).toBeLessThanOrEqual(MAX_X_RATIO);
        expect(particle.yRatio).toBeGreaterThanOrEqual(0);
        expect(particle.yRatio).toBeLessThan(1);
        expect(particle.opacity).toBeGreaterThan(0);
        expect(particle.opacity).toBeLessThanOrEqual(1);
        if (particle.kind === 'svg') {
          expect(HEADER_SVG_SHAPES[particle.shape]).toBeDefined();
        }
      });
      expect(new Set(particles.map(p => p.layerIndex)).size).toBe(LAYER_COUNT);
    });
  });

  it('renders nothing for NONE, unknown themes, disabled, or OS reduce-motion', async () => {
    let noneTree;
    await act(async () => {
      noneTree = renderer.create(<HeaderAnimationOverlay theme="NONE" />);
    });
    expect(noneTree.toJSON()).toBeNull();

    let unknownTree;
    await act(async () => {
      unknownTree = renderer.create(<HeaderAnimationOverlay theme="UNKNOWN" />);
    });
    expect(unknownTree.toJSON()).toBeNull();

    let disabledTree;
    await act(async () => {
      disabledTree = renderer.create(<HeaderAnimationOverlay theme="HOLI" enabled={false} />);
    });
    expect(disabledTree.toJSON()).toBeNull();

    AccessibilityInfo.isReduceMotionEnabled.mockResolvedValueOnce(true);
    let reducedTree;
    await act(async () => {
      reducedTree = renderer.create(<HeaderAnimationOverlay theme="DIWALI" />);
    });
    expect(reducedTree.toJSON()).toBeNull();
  });

  it('starts 4 native Animated layers across themes and mounts LottieView for Lottie themes', async () => {
    for (const theme of ACTIVE_THEMES) {
      loopStartSpy.mockClear();
      mockLottiePlay.mockClear();
      let tree;
      await act(async () => {
        tree = renderer.create(<HeaderAnimationOverlay theme={theme} count={RENDER_COUNT} />);
      });
      const container = tree.root.findAllByType('View')[0];
      expect(container.props.pointerEvents).toBe('none');
      await act(async () => {
        container.props.onLayout({ nativeEvent: { layout: { width: TEST_WIDTH, height: TEST_HEIGHT } } });
      });
      expect(loopStartSpy).toHaveBeenCalledTimes(LAYER_COUNT);
      if (LOTTIE_THEMES.has(theme)) {
        expect(tree.root.findAllByType('LottieViewMock')).toHaveLength(1);
        expect(mockLottiePlay).toHaveBeenCalled();
      }
    }
  });

  it('pauses on background/blur and resumes on active/focus for both layers and LottieView', async () => {
    let appStateListener;
    AppState.addEventListener.mockImplementation((_event, listener) => {
      appStateListener = listener;
      return { remove: jest.fn() };
    });

    const { NavigationContext } = require('@react-navigation/native');
    const listeners = {};
    const mockNav = {
      isFocused: () => true,
      addListener: jest.fn((event, cb) => {
        listeners[event] = cb;
        return jest.fn();
      }),
    };

    let tree;
    await act(async () => {
      tree = renderer.create(
        <NavigationContext.Provider value={mockNav}>
          <HeaderAnimationOverlay theme="DIWALI" count={LAYER_COUNT} />
        </NavigationContext.Provider>,
      );
    });

    await act(async () => {
      tree.root.findAllByType('View')[0].props.onLayout({
        nativeEvent: { layout: { width: TEST_WIDTH, height: TEST_HEIGHT } },
      });
    });

    loopStartSpy.mockClear();
    loopStopSpy.mockClear();
    mockLottiePlay.mockClear();
    mockLottiePause.mockClear();

    await act(async () => {
      appStateListener('background');
    });
    expect(loopStopSpy).toHaveBeenCalledTimes(LAYER_COUNT);
    expect(mockLottiePause).toHaveBeenCalledTimes(1);

    await act(async () => {
      appStateListener('active');
    });
    expect(loopStartSpy).toHaveBeenCalledTimes(LAYER_COUNT);
    expect(mockLottiePlay).toHaveBeenCalledTimes(1);

    loopStartSpy.mockClear();
    loopStopSpy.mockClear();
    mockLottiePlay.mockClear();
    mockLottiePause.mockClear();

    await act(async () => {
      listeners.blur();
    });
    expect(loopStopSpy).toHaveBeenCalledTimes(LAYER_COUNT);
    expect(mockLottiePause).toHaveBeenCalledTimes(1);

    await act(async () => {
      listeners.focus();
    });
    expect(loopStartSpy).toHaveBeenCalledTimes(LAYER_COUNT);
    expect(mockLottiePlay).toHaveBeenCalledTimes(1);
  });
});
