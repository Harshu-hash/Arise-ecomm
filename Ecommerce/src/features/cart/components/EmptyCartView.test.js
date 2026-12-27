import React from 'react';
import renderer, { act } from 'react-test-renderer';
import EmptyCartView from './EmptyCartView';
import { useGetHomeQuery } from '@features/home/api/home.query';
import { useGetWishlistQuery } from '@features/wishlist/api/wishlist.query';

jest.mock('@features/home/api/home.query', () => ({
  useGetHomeQuery: jest.fn(),
}));
jest.mock('@features/wishlist/api/wishlist.query', () => ({
  useGetWishlistQuery: jest.fn(),
}));
jest.mock('react-native-vector-icons/Feather', () => 'Icon');
jest.mock('react-native-svg', () => {
  const ReactMock = require('react');
  const mockSvg = name => props => ReactMock.createElement(name, props, props.children);
  return {
    __esModule: true,
    default: mockSvg('Svg'),
    Circle: mockSvg('Circle'),
    Ellipse: mockSvg('Ellipse'),
    G: mockSvg('G'),
    Line: mockSvg('Line'),
    Path: mockSvg('Path'),
    Rect: mockSvg('Rect'),
  };
});
jest.mock('@shared/components', () => {
  const ReactMock = require('react');
  return {
    EmptyCartIllustration: props => ReactMock.createElement('EmptyCartIllustrationMock', props),
    HorizontalProductRail: props => ReactMock.createElement('HorizontalProductRailMock', props),
    PriceBlock: props => ReactMock.createElement('PriceBlockMock', props),
  };
});
jest.mock('@shared/ui/PressableScale', () => {
  const ReactMock = require('react');
  return props => ReactMock.createElement('PressableScaleMock', props, props.children);
});

const SAMPLE_HOME = {
  sections: [
    {
      type: 'SUGGESTED_PRODUCTS',
      items: [{ id: 'p-1', name: 'Running Shoes', image: 'https://example.com/1.png', price: 999, mrp: 1999 }],
    },
  ],
};

const SAMPLE_WISHLIST = {
  items: [{ id: 'w-1', name: 'Wireless Buds', image: 'https://example.com/2.png', price: 1499, mrp: 2999 }],
};

describe('EmptyCartView', () => {
  beforeEach(() => {
    useGetHomeQuery.mockReturnValue({ data: SAMPLE_HOME });
    useGetWishlistQuery.mockReturnValue({ data: SAMPLE_WISHLIST });
  });

  it('renders guest CTAs, shortcuts, and picked-for-you rail without wishlist', async () => {
    const navigation = { navigate: jest.fn() };
    let tree;
    await act(async () => {
      tree = renderer.create(
        <EmptyCartView
          navigation={navigation}
          isAuthenticated={false}
          savedForLater={[]}
          onMoveToCart={jest.fn()}
        />,
      );
    });

    const texts = tree.root.findAllByType('Text').map(n => n.props.children);
    expect(texts).toContain('Your cart is empty!');
    expect(texts).toContain('Sign In');
    expect(texts).toContain('Picked For You');
    expect(texts).not.toContain('From Your Wishlist');

    const signInBtn = tree.root.findAllByType('PressableScaleMock').find(n =>
      n.findAllByType('Text').some(t => t.props.children === 'Sign In'),
    );
    await act(async () => {
      signInBtn.props.onPress();
    });
    expect(navigation.navigate).toHaveBeenCalledWith('Login', { returnTo: 'Cart' });
  });

  it('renders saved-for-later move action, wishlist rail, and product navigation when signed in', async () => {
    const navigation = { navigate: jest.fn() };
    const onMoveToCart = jest.fn();
    let tree;
    await act(async () => {
      tree = renderer.create(
        <EmptyCartView
          navigation={navigation}
          isAuthenticated
          savedForLater={[{ id: 's-1', name: 'Cotton Hoodie', image: 'https://example.com/s.png', price: 799, mrp: 1299 }]}
          onMoveToCart={onMoveToCart}
        />,
      );
    });

    const texts = tree.root.findAllByType('Text').map(n => n.props.children);
    expect(texts).toContain('Wishlist (1)');
    expect(texts).toContain('Saved for later (1)');
    expect(texts).toContain('From Your Wishlist');

    const moveBtn = tree.root.findAllByType('PressableScaleMock').find(n =>
      n.findAllByType('Text').some(t => t.props.children === 'Move to cart'),
    );
    await act(async () => {
      moveBtn.props.onPress();
    });
    expect(onMoveToCart).toHaveBeenCalledWith('s-1');

    const rails = tree.root.findAllByType('HorizontalProductRailMock');
    expect(rails).toHaveLength(2);
    await act(async () => {
      rails[0].props.onPressItem({ id: 'w-1' });
    });
    expect(navigation.navigate).toHaveBeenCalledWith('ProductDetail', { productId: 'w-1' });
  });
});
