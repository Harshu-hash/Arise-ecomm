import React, { useCallback } from 'react';
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '@constants/colors';
import { RADIUS, SPACING } from '@constants/spacing';
import { optionCards } from '../utils/optionCards';
import { formatINR } from '../utils/productPricing';

const THUMB_W = 56;
const THUMB_H = 68;
const THUMB_RADIUS = 10;
const SIZE_MIN_W = 48;
const SIZE_H = 40;

const ColourThumb = React.memo(({ item, active, onSelect }) => {
  const handlePress = useCallback(() => onSelect(item.name), [item.name, onSelect]);
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={handlePress}>
      <Image source={{ uri: item.image }} style={[styles.colourThumb, active && styles.colourThumbActive]} />
    </TouchableOpacity>
  );
});

const OptionCardBtn = React.memo(({ optionCode, card, active, onSelect }) => {
  const handlePress = useCallback(() => onSelect(optionCode, card.value), [optionCode, card.value, onSelect]);
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      style={[styles.optionCard, active && styles.optionCardActive, !card.inStock && styles.optionCardOut]}
    >
      <Text style={[styles.optionTitle, active && styles.optionTitleActive]}>{card.value}</Text>
      {card.price != null ? <Text style={styles.optionPrice}>{formatINR(card.price)}</Text> : null}
      {!card.inStock ? <Text style={styles.optionOut}>Out of stock</Text> : null}
    </TouchableOpacity>
  );
});

const SizePill = React.memo(({ size, active, error, onSelect }) => {
  const handlePress = useCallback(() => onSelect(size), [size, onSelect]);
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      style={[styles.sizeBox, active && styles.sizeBoxActive, error && styles.sizeBoxError]}
    >
      <Text style={[styles.sizeText, active && styles.sizeTextActive]}>{size}</Text>
    </TouchableOpacity>
  );
});

/** Colour, attribute-option, and size selectors inside the product hero card. */
const ProductVariantPickers = ({
  product,
  colours,
  selectedColor,
  onSelectColor,
  options,
  selectedOptions,
  onSelectOption,
  selectedSize,
  sizeError,
  onSelectSize,
  onOpenSizeChart,
}) => {
  const keyColour = useCallback(c => c.name, []);
  const renderColour = useCallback(
    ({ item }) => <ColourThumb item={item} active={item.name === selectedColor} onSelect={onSelectColor} />,
    [selectedColor, onSelectColor],
  );

  return (
    <>
      {colours.length > 0 ? (
        <View style={styles.group}>
          <Text style={styles.groupLabel}>
            <Text style={styles.groupLabelBold}>Colour: </Text>
            {selectedColor}
          </Text>
          <FlatList data={colours} horizontal keyExtractor={keyColour} showsHorizontalScrollIndicator={false} style={styles.colourList} renderItem={renderColour} />
        </View>
      ) : null}

      {options.map(option => (
        <View key={option.code} style={styles.group}>
          <Text style={styles.groupLabel}>
            <Text style={styles.groupLabelBold}>{`${option.name}: `}</Text>
            {selectedOptions[option.code]}
          </Text>
          <View style={styles.chipWrap}>
            {optionCards(product.variants, option, { selectedOptions, selectedColor, selectedSize, options }).map(card => (
              <OptionCardBtn key={card.value} optionCode={option.code} card={card} active={selectedOptions[option.code] === card.value} onSelect={onSelectOption} />
            ))}
          </View>
        </View>
      ))}

      {product.sizes.length > 0 ? (
        <View style={styles.group}>
          <View style={styles.sizeHeader}>
            <Text style={styles.groupLabelBold}>Select Size</Text>
            {product.sizeChart ? (
              <TouchableOpacity onPress={onOpenSizeChart}>
                <Text style={styles.sizeChartLink}>Size Chart ›</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <View style={styles.chipWrap}>
            {product.sizes.map(s => (
              <SizePill key={s} size={s} active={selectedSize === s} error={sizeError} onSelect={onSelectSize} />
            ))}
          </View>
          {sizeError ? <Text style={styles.sizeError}>Please select a size</Text> : null}
        </View>
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  group: { marginTop: SPACING.l, paddingTop: SPACING.m, borderTopWidth: 1, borderTopColor: COLORS.cardBorder },
  groupLabel: { fontSize: 13, color: COLORS.textSecondary },
  groupLabelBold: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  colourList: { marginTop: SPACING.s },
  colourThumb: { width: THUMB_W, height: THUMB_H, borderRadius: THUMB_RADIUS, marginRight: SPACING.s, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.mutedBg },
  colourThumbActive: { borderColor: COLORS.primary, borderWidth: 2 },
  sizeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.s },
  sizeChartLink: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.s, marginTop: SPACING.xs },
  optionCard: { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: RADIUS.m, paddingHorizontal: SPACING.m, paddingVertical: SPACING.s, minWidth: 88, backgroundColor: COLORS.white },
  optionCardActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  optionCardOut: { opacity: 0.55 },
  optionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  optionTitleActive: { color: COLORS.primary },
  optionPrice: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginTop: 2 },
  optionOut: { fontSize: 10, color: COLORS.offerRed, fontWeight: '600', marginTop: 2 },
  sizeBox: { minWidth: SIZE_MIN_W, height: SIZE_H, borderRadius: RADIUS.s, borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACING.m, backgroundColor: COLORS.white },
  sizeBoxActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  sizeBoxError: { borderColor: COLORS.error },
  sizeText: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  sizeTextActive: { color: COLORS.primary, fontWeight: '700' },
  sizeError: { fontSize: 12, color: COLORS.error, fontWeight: '600', marginTop: SPACING.xs },
});

export default React.memo(ProductVariantPickers);
