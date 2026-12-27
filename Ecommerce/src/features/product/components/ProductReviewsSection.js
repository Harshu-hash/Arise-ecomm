import React, { useCallback } from 'react';
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '@constants/colors';
import { RADIUS, SPACING } from '@constants/spacing';

const MAX_STARS = 5;
const STAR_TIERS = Array.from({ length: MAX_STARS }, (_, idx) => MAX_STARS - idx);
const PERCENT_FACTOR = 100;
const CARD_WIDTH_RATIO = 0.72;
const PHOTO_SIZE = 74;

const ReviewCard = React.memo(({ item, cardWidth, onReadMore }) => (
  <View style={[styles.reviewCard, { width: cardWidth }]}>
    <View style={styles.reviewTop}>
      <View style={styles.reviewBadge}>
        <Text style={styles.reviewBadgeText}>{item.rating}</Text>
        <Icon name="star" size={11} color={COLORS.white} />
      </View>
      <Text style={styles.reviewDate}>{item.date}</Text>
    </View>
    <Text style={styles.reviewBody} numberOfLines={3}>
      {item.title ? <Text style={styles.reviewTitle}>{`${item.title}\n`}</Text> : null}
      {item.text}
      <Text style={styles.readMore} onPress={onReadMore}>
        {' read more'}
      </Text>
    </Text>
    <View style={styles.authorRow}>
      <Icon name="check-circle" size={14} color={COLORS.ratingGreen} />
      <Text style={styles.authorText}>{item.authorDisplayName}</Text>
    </View>
  </View>
));

/** Unified Ratings, Reviews, Customer Photos & Questions & Answers card. */
const ProductReviewsSection = ({
  product,
  reviews,
  distribution,
  reviewPhotos,
  onViewReviews,
  onViewQuestions,
}) => {
  const { width } = useWindowDimensions();
  const cardWidth = width * CARD_WIDTH_RATIO;

  const keyPhoto = useCallback((u, i) => `rv-${i}-${u}`, []);
  const renderPhoto = useCallback(({ item }) => <Image source={{ uri: item }} style={styles.photo} />, []);
  const keyReview = useCallback(r => r.id, []);
  const renderReview = useCallback(
    ({ item }) => <ReviewCard item={item} cardWidth={cardWidth} onReadMore={onViewReviews} />,
    [cardWidth, onViewReviews],
  );

  return (
    <View style={styles.card}>
      {product.reviewCount > 0 ? (
        <>
          <View style={styles.headerRow}>
            <Text style={styles.cardTitle}>Ratings &amp; Reviews</Text>
            <TouchableOpacity onPress={onViewReviews}>
              <Text style={styles.viewAll}>View All ›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.scoreBadge}>
              <Text style={styles.scoreText}>{product.rating}</Text>
              <Icon name="star" size={15} color={COLORS.white} />
            </View>
            <TouchableOpacity style={styles.countBox} onPress={onViewReviews}>
              <Text style={styles.countStrong}>{`${product.ratingCount} ratings`}</Text>
              <Text style={styles.countSub}>{`${product.reviewCount} verified reviews`}</Text>
            </TouchableOpacity>
          </View>

          {distribution ? (
            <View style={styles.distBox}>
              {STAR_TIERS.map(star => {
                const count = distribution[star] ?? 0;
                const pct = product.ratingCount > 0 ? Math.round((count / product.ratingCount) * PERCENT_FACTOR) : 0;
                return (
                  <View key={star} style={styles.distRow}>
                    <Text style={styles.distLabel}>{`${star} ★`}</Text>
                    <View style={styles.distTrack}>
                      <View style={[styles.distFill, { width: `${pct}%` }]} />
                    </View>
                    <Text style={styles.distCount}>{count}</Text>
                  </View>
                );
              })}
            </View>
          ) : null}

          {reviewPhotos.length > 0 ? (
            <FlatList
              data={reviewPhotos}
              horizontal
              keyExtractor={keyPhoto}
              showsHorizontalScrollIndicator={false}
              style={styles.photoList}
              renderItem={renderPhoto}
            />
          ) : null}

          {reviews.length > 0 ? (
            <FlatList
              data={reviews}
              horizontal
              keyExtractor={keyReview}
              showsHorizontalScrollIndicator={false}
              style={styles.reviewList}
              renderItem={renderReview}
            />
          ) : null}
        </>
      ) : null}

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onViewQuestions}
        style={[styles.qaRow, product.reviewCount > 0 && styles.qaDivider]}
      >
        <View style={styles.qaIconCircle}>
          <Icon name="help-circle" size={18} color={COLORS.primary} />
        </View>
        <View style={styles.qaBody}>
          <Text style={styles.qaTitle}>Questions &amp; Answers</Text>
          <Text style={styles.qaSub}>Ask buyers and sellers about this product</Text>
        </View>
        <Icon name="chevron-right" size={18} color={COLORS.textTertiary} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    marginBottom: SPACING.s,
    padding: SPACING.l,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.m },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  viewAll: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.m },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.ratingGreen,
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.s,
    borderRadius: RADIUS.m,
  },
  scoreText: { fontSize: 18, fontWeight: '800', color: COLORS.white },
  countBox: { flex: 1 },
  countStrong: { fontSize: 13.5, fontWeight: '700', color: COLORS.textPrimary },
  countSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  distBox: { marginTop: SPACING.l, gap: 6 },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.s },
  distLabel: { width: 28, fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  distTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: COLORS.mutedBg, overflow: 'hidden' },
  distFill: { height: 6, borderRadius: 3, backgroundColor: COLORS.starGold },
  distCount: { width: 30, fontSize: 12, color: COLORS.textSecondary, textAlign: 'right' },
  photoList: { marginTop: SPACING.l },
  photo: { width: PHOTO_SIZE, height: PHOTO_SIZE, borderRadius: RADIUS.m, marginRight: SPACING.s, backgroundColor: COLORS.mutedBg },
  reviewList: { marginTop: SPACING.l },
  reviewCard: {
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: RADIUS.m,
    padding: SPACING.m,
    marginRight: SPACING.m,
    justifyContent: 'space-between',
    backgroundColor: COLORS.mutedBg,
  },
  reviewTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reviewBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.ratingGreen, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.xs },
  reviewBadgeText: { color: COLORS.white, fontWeight: '700', fontSize: 12 },
  reviewDate: { fontSize: 11.5, color: COLORS.textSecondary },
  reviewBody: { fontSize: 13, color: COLORS.textPrimary, lineHeight: 20, marginTop: SPACING.s },
  reviewTitle: { fontWeight: '700', color: COLORS.textPrimary },
  readMore: { color: COLORS.primary, fontWeight: '700' },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.m },
  authorText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  qaRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.m },
  qaDivider: { marginTop: SPACING.l, paddingTop: SPACING.l, borderTopWidth: 1, borderTopColor: COLORS.cardBorder },
  qaIconCircle: { width: 34, height: 34, borderRadius: RADIUS.round, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  qaBody: { flex: 1 },
  qaTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  qaSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});

export default React.memo(ProductReviewsSection);
