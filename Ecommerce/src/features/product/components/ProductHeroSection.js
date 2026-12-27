import React, { useCallback } from 'react';
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import StarIcon from 'react-native-vector-icons/FontAwesome';
import Animated from 'react-native-reanimated';
import { COLORS } from '@constants/colors';
import { RADIUS, SPACING } from '@constants/spacing';
import { formatINR } from '../utils/productPricing';
import ProductVariantPickers from './ProductVariantPickers';

const T = {
  galleryAspect: 1.05,
  actionIcon: 19,
  starSize: 11,
  titleSize: 16,
  priceSize: 22,
  mrpSize: 13,
  badgeFont: 11,
  dotSize: 6,
  dotActiveW: 16,
  pillPadV: 6,
};

const GallerySlide = React.memo(({ uri, width }) => (
  <Image source={{ uri }} style={{ width, height: width * T.galleryAspect, backgroundColor: COLORS.mutedBg }} resizeMode="cover" />
));

/** Top hero card: gallery carousel, rating/actions strip, price & discount, offers link, and variant pickers. */
const ProductHeroSection = ({
  product,
  gallery,
  activeImage,
  onChangeImage,
  price,
  mrp,
  discountPct,
  campaign,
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
  onOpenOffers,
  priceAlertOn,
  onTogglePriceAlert,
  wishlisted,
  heartAnimatedStyle,
  onToggleWishlist,
  onShare,
}) => {
  const { width } = useWindowDimensions();
  const handleMomentumEnd = useCallback(e => onChangeImage(Math.round(e.nativeEvent.contentOffset.x / width)), [onChangeImage, width]);
  const renderSlide = useCallback(({ item }) => <GallerySlide uri={item} width={width} />, [width]);
  const keySlide = useCallback((uri, i) => `${uri}-${i}`, []);

  return (
    <View style={styles.card}>
      <View>
        <FlatList data={gallery} horizontal pagingEnabled keyExtractor={keySlide} showsHorizontalScrollIndicator={false} onMomentumScrollEnd={handleMomentumEnd} renderItem={renderSlide} />
        {product.ratingCount > 0 ? (
          <View style={styles.ratingPill}>
            <Text style={styles.ratingText}>{product.rating}</Text>
            <StarIcon name="star" size={T.starSize} color={COLORS.starGold} />
            <View style={styles.ratingDiv} />
            <Text style={styles.ratingCount}>{product.ratingCount}</Text>
          </View>
        ) : null}
        <View style={styles.floatingActions}>
          <TouchableOpacity style={styles.circleBtn} activeOpacity={0.75} onPress={onTogglePriceAlert}>
            <Icon name={priceAlertOn ? 'bell' : 'bell-off'} size={T.actionIcon} color={priceAlertOn ? COLORS.primary : COLORS.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.circleBtn} activeOpacity={0.75} onPress={onToggleWishlist}>
            <Animated.View style={heartAnimatedStyle}>
              <Icon name="heart" size={T.actionIcon} color={wishlisted ? COLORS.offerRed : COLORS.textPrimary} />
            </Animated.View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.circleBtn} activeOpacity={0.75} onPress={onShare}>
            <Icon name="share-2" size={T.actionIcon} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
        {gallery.length > 1 ? (
          <View style={styles.dots}>
            {gallery.map((_, i) => (
              <View key={i} style={[styles.dot, i === activeImage && styles.dotActive]} />
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        {product.brand ? <Text style={styles.brand}>{product.brand}</Text> : null}
        <Text style={styles.title}>{product.name}</Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatINR(price)}</Text>
          {mrp > price ? <Text style={styles.mrp}>{formatINR(mrp)}</Text> : null}
          {discountPct > 0 ? (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>{`${discountPct}% OFF`}</Text>
            </View>
          ) : null}
        </View>

        {campaign ? <Text style={styles.campaignText}>{`Extra ${campaign.extraOffPct}% off on ${campaign.name}`}</Text> : null}

        <TouchableOpacity activeOpacity={0.8} style={styles.offersBar} onPress={onOpenOffers}>
          <View style={styles.offersLeft}>
            <Icon name="tag" size={14} color={COLORS.ratingGreen} />
            <Text style={styles.offersText}>Bank offers &amp; coupon discounts available</Text>
          </View>
          <Text style={styles.offersLink}>View ›</Text>
        </TouchableOpacity>

        <ProductVariantPickers
          product={product}
          colours={colours}
          selectedColor={selectedColor}
          onSelectColor={onSelectColor}
          options={options}
          selectedOptions={selectedOptions}
          onSelectOption={onSelectOption}
          selectedSize={selectedSize}
          sizeError={sizeError}
          onSelectSize={onSelectSize}
          onOpenSizeChart={onOpenSizeChart}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.white, paddingBottom: SPACING.xs },
  ratingPill: { position: 'absolute', left: SPACING.l, bottom: SPACING.l, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.94)', paddingHorizontal: SPACING.s, paddingVertical: T.pillPadV, borderRadius: RADIUS.round, gap: SPACING.xs },
  ratingText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  ratingDiv: { width: 1, height: 12, backgroundColor: COLORS.border, marginHorizontal: 2 },
  ratingCount: { fontSize: 12, color: COLORS.textSecondary },
  floatingActions: { position: 'absolute', right: SPACING.m, top: SPACING.m, gap: SPACING.s },
  circleBtn: { width: 38, height: 38, borderRadius: RADIUS.round, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', elevation: 2 },
  dots: { position: 'absolute', bottom: SPACING.m, alignSelf: 'center', flexDirection: 'row', gap: 5 },
  dot: { width: T.dotSize, height: T.dotSize, borderRadius: T.dotSize, backgroundColor: 'rgba(255,255,255,0.65)' },
  dotActive: { width: T.dotActiveW, backgroundColor: COLORS.primary },
  body: { paddingHorizontal: SPACING.l, paddingTop: SPACING.m },
  brand: { fontSize: 12, fontWeight: '700', color: COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.4 },
  title: { fontSize: T.titleSize, fontWeight: '600', color: COLORS.textPrimary, marginTop: 2, lineHeight: 22 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.s, marginTop: SPACING.m },
  price: { fontSize: T.priceSize, fontWeight: '800', color: COLORS.textPrimary },
  mrp: { fontSize: T.mrpSize, color: COLORS.textSecondary, textDecorationLine: 'line-through' },
  discountBadge: { backgroundColor: COLORS.ratingGreenBg, paddingHorizontal: SPACING.s, paddingVertical: 3, borderRadius: RADIUS.xs },
  discountText: { fontSize: T.badgeFont, fontWeight: '700', color: COLORS.ratingGreen },
  campaignText: { fontSize: 12, fontWeight: '600', color: COLORS.ratingGreen, marginTop: 4 },
  offersBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: SPACING.m, paddingHorizontal: SPACING.m, paddingVertical: SPACING.s + 2, borderRadius: RADIUS.m, backgroundColor: COLORS.ratingGreenBg },
  offersLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.s, flex: 1 },
  offersText: { fontSize: 12.5, fontWeight: '600', color: COLORS.textPrimary },
  offersLink: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
});

export default React.memo(ProductHeroSection);
