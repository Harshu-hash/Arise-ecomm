import React from 'react';
import { TouchableOpacity } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import ProductDeliveryTrustCard from './ProductDeliveryTrustCard';
import ProductInfoCard from './ProductInfoCard';
import ProductRecommendationsSection from './ProductRecommendationsSection';
import { deriveVariantState } from '../utils/productPricing';

jest.mock('react-native-vector-icons/Feather', () => 'Icon');
jest.mock('@shared/components', () => {
  const ReactMock = require('react');
  return {
    HorizontalProductRail: props => ReactMock.createElement('HorizontalProductRailMock', props),
  };
});

describe('ProductDetail reorganized sections', () => {
  it('renders unified delivery & trust card once and triggers address change', async () => {
    const onChangeAddress = jest.fn();
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ProductDeliveryTrustCard
          deliveryAddress={{ name: 'Harsh', pincode: '560001', address: 'MG Road, Bengaluru' }}
          deliveryDate="Mon, 30 Dec"
          onChangeAddress={onChangeAddress}
        />,
      );
    });
    const texts = tree.root.findAllByType('Text').map(n => n.props.children);
    expect(texts).toContain('Pay on Delivery');
    expect(texts).toContain('7-Day Returns');
    expect(texts).toContain('100% Genuine');
    const changeBtn = tree.root.findAllByType(TouchableOpacity)[0];
    await act(async () => {
      changeBtn.props.onPress();
    });
    expect(onChangeAddress).toHaveBeenCalledTimes(1);
  });

  it('toggles collapsible More Information cleanly inside ProductInfoCard', async () => {
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ProductInfoCard
          product={{
            specifications: [{ label: 'Fabric', value: '100% Cotton' }],
            description: 'PRODUCT STORY\nBreathable everyday cotton shirt.',
            productCode: 'PRD-101',
            countryOfOrigin: 'India',
          }}
        />,
      );
    });
    expect(tree.root.findAllByType('Text').map(n => n.props.children)).not.toContain('Product Code: PRD-101');
    const toggle = tree.root.findAllByType(TouchableOpacity)[0];
    await act(async () => {
      toggle.props.onPress();
    });
    expect(tree.root.findAllByType('Text').map(n => n.props.children)).toContain('Product Code: PRD-101');
  });

  it('deduplicates similar and suggested recommendations in All tab', async () => {
    const similar = [{ id: 'p-1', name: 'Item One', price: 499, mrp: 999 }];
    const suggested = [
      { id: 'p-1', name: 'Item One', price: 499, mrp: 999 },
      { id: 'p-2', name: 'Item Two', price: 699, mrp: 999 },
    ];
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ProductRecommendationsSection
          similarProducts={similar}
          suggestedProducts={suggested}
          onPressProduct={jest.fn()}
        />,
      );
    });
    const rail = tree.root.findByType('HorizontalProductRailMock');
    expect(rail.props.data.map(p => p.id)).toEqual(['p-1', 'p-2']);
  });

const SAMPLE_BASE_PRICE = 999;
const SAMPLE_BASE_MRP = 1999;
const SAMPLE_VARIANT_PRICE = 899;
const SAMPLE_VARIANT_MRP = 1799;
const EXPECTED_DISCOUNT_PCT = 50;
const SAMPLE_STOCK = 3;

  it('derives active variant price and discount safely', () => {
    const state = deriveVariantState({
      product: {
        price: SAMPLE_BASE_PRICE,
        mrp: SAMPLE_BASE_MRP,
        image: 'https://example.com/p.png',
        sizes: ['M'],
        variants: [{ id: 'v1', size: 'M', color: 'Blue', price: SAMPLE_VARIANT_PRICE, mrp: SAMPLE_VARIANT_MRP, stock: SAMPLE_STOCK, images: [] }],
      },
      selectedColor: 'Blue',
      selectedSize: 'M',
      selectedOptions: {},
    });
    expect(state.price).toBe(SAMPLE_VARIANT_PRICE);
    expect(state.discountPct).toBe(EXPECTED_DISCOUNT_PCT);
    expect(state.variantLabel).toBe('Blue, Size M');
  });
});
