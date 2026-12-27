import React from 'react';
import renderer from 'react-test-renderer';

const mockIsLiquidGlassAvailable = jest.fn(() => false);

jest.mock('expo-glass-effect', () => {
  const ReactMock = require('react');
  return {
    isLiquidGlassAvailable: () => mockIsLiquidGlassAvailable(),
    GlassView: props => ReactMock.createElement('GlassView', props),
  };
});

describe('GlassBackdrop', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  it('renders layered frost fallback when liquid glass is unavailable', () => {
    mockIsLiquidGlassAvailable.mockReturnValue(false);
    const GlassBackdrop = require('./GlassBackdrop').default;
    const lightTree = renderer.create(<GlassBackdrop tint="light" />);
    const darkTree = renderer.create(<GlassBackdrop tint="dark" />);

    expect(lightTree.root.findByType('View').props.pointerEvents).toBe('none');
    expect(lightTree.toJSON().children).toHaveLength(1);
    expect(darkTree.toJSON().props.style).not.toEqual(lightTree.toJSON().props.style);
  });

  it('renders GlassView when liquid glass is available', () => {
    mockIsLiquidGlassAvailable.mockReturnValue(true);
    const GlassBackdrop = require('./GlassBackdrop').default;
    const tree = renderer.create(<GlassBackdrop />);
    const glass = tree.root.findByType('GlassView');
    expect(glass.props.pointerEvents).toBe('none');
    expect(glass.props.glassEffectStyle).toBe('regular');
  });
});
