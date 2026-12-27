import React, { useCallback } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '@constants/colors';
import { RADIUS, SPACING } from '@constants/spacing';
import { PriceBlock } from '@shared/components';
import PressableScale from '@shared/ui/PressableScale';

const THUMB_SIZE = 56;
const PRICE_TOP_MARGIN = 4;
const BTN_VERTICAL_PAD = 6;
const SAVED_NAME_SIZE = 12.5;
const SAVED_TITLE_SIZE = 14;
const SHADOW_RADIUS = 6;
const SHADOW_OPACITY = 0.05;

const SavedForLaterRow = React.memo(({ item, onMoveToCart }) => {
  const handleMove = useCallback(() => {
    onMoveToCart(item.id);
  }, [onMoveToCart, item.id]);

  return (
    <View style={styles.row}>
      <Image source={{ uri: item.image }} style={styles.image} resizeMode="cover" />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {item.name}
        </Text>
        <PriceBlock price={item.price} mrp={item.mrp} style={styles.price} />
      </View>
      <PressableScale haptic="light" onPress={handleMove} style={styles.moveBtn}>
        <Text style={styles.moveBtnText}>Move to cart</Text>
      </PressableScale>
    </View>
  );
});

/** Shared "Saved for later" card rendered in both empty and populated cart views. */
const SavedForLaterSection = ({ items, onMoveToCart, style }) => {
  if (!items?.length) {
    return null;
  }

  return (
    <View style={[styles.wrapper, style]}>
      <Text style={styles.title}>{`Saved for later (${items.length})`}</Text>
      {items.map(item => (
        <SavedForLaterRow key={item.id} item={item} onMoveToCart={onMoveToCart} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.l,
    marginHorizontal: SPACING.l,
    padding: SPACING.l,
    marginTop: SPACING.m,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: SHADOW_OPACITY,
    shadowRadius: SHADOW_RADIUS,
    elevation: 1,
  },
  title: {
    fontSize: SAVED_TITLE_SIZE,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.m,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.m,
    paddingVertical: SPACING.s,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
  },
  image: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: RADIUS.s,
    backgroundColor: COLORS.mutedBg,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: SAVED_NAME_SIZE,
    color: COLORS.textPrimary,
  },
  price: {
    marginTop: PRICE_TOP_MARGIN,
  },
  moveBtn: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.round,
    paddingHorizontal: SPACING.m,
    paddingVertical: BTN_VERTICAL_PAD,
  },
  moveBtnText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
});

export default React.memo(SavedForLaterSection);
