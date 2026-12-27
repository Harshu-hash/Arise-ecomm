import React, { useCallback, useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '@constants/colors';
import { RADIUS, SPACING } from '@constants/spacing';
import { EmptyCartIllustration, HorizontalProductRail } from '@shared/components';
import PressableScale from '@shared/ui/PressableScale';
import { useGetHomeQuery } from '@features/home/api/home.query';
import { HOME_SECTION_TYPES } from '@features/home/api/home.mapper';
import { useGetWishlistQuery } from '@features/wishlist/api/wishlist.query';
import SavedForLaterSection from './SavedForLaterSection';

const TOKENS = {
  illustrationSize: 148,
  maxRailItems: 10,
  chipIcon: 14,
  perkIcon: 13,
  heroTitle: 20,
  heroSubtitle: 13.5,
  railTitle: 16,
  chipFont: 12.5,
  perkFont: 11.5,
  shadowRadius: 8,
  shadowOpacity: 0.06,
  ctaElevation: 3,
  ctaShadowOpacity: 0.22,
  ctaShadowRadius: 6,
  subtitleLineHeight: 19,
  subtitleMaxWidth: 280,
  tightTracking: -0.3,
  chipGap: 5,
  chipVPad: 7,
  perkSize: 28,
  perkGap: 4,
  bodyFont: 14,
};

const TRUST_PERKS = [
  { id: 'genuine', icon: 'shield', label: '100% Genuine', color: COLORS.primary, bg: COLORS.primaryLight },
  { id: 'delivery', icon: 'truck', label: 'Fast Delivery', color: COLORS.ratingGreen, bg: COLORS.ratingGreenBg },
  { id: 'returns', icon: 'rotate-ccw', label: 'Easy Returns', color: COLORS.warning, bg: COLORS.etaGoldLight },
];

const SHORTCUTS = [
  { id: 'cats', icon: 'grid', label: 'Categories', color: COLORS.textPrimary, target: ['MainTabs', { screen: 'Categories' }] },
  { id: 'deals', icon: 'tag', label: 'Deals', color: COLORS.offerRed, target: ['Offers'] },
  { id: 'search', icon: 'search', label: 'Search', color: COLORS.primary, target: ['Search'] },
];

const pickHomePicks = homeData => {
  const sections = (homeData?.sections ?? []).filter(
    section =>
      section.type === HOME_SECTION_TYPES.suggestedProducts ||
      section.type === HOME_SECTION_TYPES.productFeed,
  );
  const seen = new Set();
  const picks = [];
  for (const section of sections) {
    for (const item of section.items ?? []) {
      if (item?.id && !seen.has(item.id)) {
        seen.add(item.id);
        picks.push(item);
        if (picks.length >= TOKENS.maxRailItems) {
          return picks;
        }
      }
    }
  }
  return picks;
};

const ShortcutChip = React.memo(({ item, navigation }) => {
  const handlePress = useCallback(() => {
    navigation?.navigate(...item.target);
  }, [navigation, item.target]);

  return (
    <TouchableOpacity activeOpacity={0.8} onPress={handlePress} style={styles.shortcutChip}>
      <Icon name={item.icon} size={TOKENS.chipIcon} color={item.color} />
      <Text style={styles.shortcutText}>{item.label}</Text>
    </TouchableOpacity>
  );
});

const RailCard = React.memo(({ title, actionLabel, onAction, items, onPressItem }) => {
  if (!items.length) {
    return null;
  }
  return (
    <View style={styles.railCard}>
      <View style={styles.railHeader}>
        <Text style={styles.railTitle}>{title}</Text>
        <TouchableOpacity activeOpacity={0.8} onPress={onAction}>
          <Text style={styles.railLink}>{actionLabel}</Text>
        </TouchableOpacity>
      </View>
      <HorizontalProductRail data={items} showRating style={styles.railList} onPressItem={onPressItem} />
    </View>
  );
});

/** Enhanced empty-cart state with clear CTAs, shortcuts, saved items, and personalized rails. */
const EmptyCartView = ({ navigation, isAuthenticated, savedForLater, onMoveToCart }) => {
  const { data: homeData } = useGetHomeQuery();
  const { data: wishlistData } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const wishlistItems = useMemo(
    () => (isAuthenticated ? (wishlistData?.items ?? []).slice(0, TOKENS.maxRailItems) : []),
    [isAuthenticated, wishlistData],
  );
  const trendingItems = useMemo(() => pickHomePicks(homeData), [homeData]);

  const handleShopNow = useCallback(() => navigation?.navigate('MainTabs', { screen: 'Home' }), [navigation]);
  const handleSecondaryCta = useCallback(() => {
    navigation?.navigate(isAuthenticated ? 'Wishlist' : 'Login', isAuthenticated ? undefined : { returnTo: 'Cart' });
  }, [isAuthenticated, navigation]);
  const handlePressProduct = useCallback(
    product => product?.id && navigation?.navigate('ProductDetail', { productId: product.id }),
    [navigation],
  );

  const secondaryLabel = !isAuthenticated ? 'Sign In' : wishlistItems.length > 0 ? `Wishlist (${wishlistItems.length})` : 'Wishlist';

  return (
    <View>
      <View style={styles.heroCard}>
        <EmptyCartIllustration size={TOKENS.illustrationSize} />
        <Text style={styles.heroTitle}>Your cart is empty!</Text>
        <Text style={styles.heroSubtitle}>
          {isAuthenticated
            ? "Looks like you haven't added anything yet. Explore fresh picks curated for you."
            : 'Sign in to sync saved items across devices, or jump straight into today’s deals.'}
        </Text>

        <View style={styles.ctaRow}>
          <PressableScale haptic="medium" onPress={handleShopNow} style={styles.primaryBtn}>
            <Icon name="shopping-bag" size={TOKENS.chipIcon} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>Shop Now</Text>
          </PressableScale>
          <PressableScale haptic="light" onPress={handleSecondaryCta} style={styles.secondaryBtn}>
            <Icon name={isAuthenticated ? 'heart' : 'log-in'} size={TOKENS.chipIcon} color={COLORS.primary} />
            <Text style={styles.secondaryBtnText}>{secondaryLabel}</Text>
          </PressableScale>
        </View>

        <View style={styles.shortcutRow}>
          {SHORTCUTS.map(item => (
            <ShortcutChip key={item.id} item={item} navigation={navigation} />
          ))}
        </View>

        <View style={styles.perkStrip}>
          {TRUST_PERKS.map(perk => (
            <View key={perk.id} style={styles.perkItem}>
              <View style={[styles.perkBadge, { backgroundColor: perk.bg }]}>
                <Icon name={perk.icon} size={TOKENS.perkIcon} color={perk.color} />
              </View>
              <Text style={styles.perkLabel}>{perk.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <SavedForLaterSection items={savedForLater} onMoveToCart={onMoveToCart} />
      <RailCard title="From Your Wishlist" actionLabel="View all" onAction={handleSecondaryCta} items={wishlistItems} onPressItem={handlePressProduct} />
      <RailCard title="Picked For You" actionLabel="Explore" onAction={handleShopNow} items={trendingItems} onPressItem={handlePressProduct} />
    </View>
  );
};

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: COLORS.white,
    alignItems: 'center',
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.l,
    paddingHorizontal: SPACING.l,
    marginHorizontal: SPACING.l,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: TOKENS.shadowOpacity,
    shadowRadius: TOKENS.shadowRadius,
    elevation: 2,
  },
  heroTitle: { fontSize: TOKENS.heroTitle, fontWeight: '700', color: COLORS.textPrimary, letterSpacing: TOKENS.tightTracking, marginTop: SPACING.m },
  heroSubtitle: { fontSize: TOKENS.heroSubtitle, color: COLORS.textSecondary, textAlign: 'center', lineHeight: TOKENS.subtitleLineHeight, marginTop: SPACING.xs, marginBottom: SPACING.l, maxWidth: TOKENS.subtitleMaxWidth },
  ctaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.m, width: '100%' },
  primaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.s, backgroundColor: COLORS.primary, paddingVertical: SPACING.m, borderRadius: RADIUS.round, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 3 }, shadowOpacity: TOKENS.ctaShadowOpacity, shadowRadius: TOKENS.ctaShadowRadius, elevation: TOKENS.ctaElevation },
  primaryBtnText: { color: COLORS.white, fontWeight: '700', fontSize: TOKENS.bodyFont },
  secondaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.s, backgroundColor: COLORS.primaryLight, paddingVertical: SPACING.m, borderRadius: RADIUS.round, borderWidth: 1, borderColor: '#BFDBFE' },
  secondaryBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: TOKENS.bodyFont },
  shortcutRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.s, marginTop: SPACING.l },
  shortcutChip: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.chipGap, paddingHorizontal: SPACING.m, paddingVertical: TOKENS.chipVPad, borderRadius: RADIUS.round, backgroundColor: COLORS.mutedBg },
  shortcutText: { fontSize: TOKENS.chipFont, fontWeight: '600', color: COLORS.textPrimary },
  perkStrip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', width: '100%', marginTop: SPACING.l, paddingTop: SPACING.m, borderTopWidth: 1, borderTopColor: COLORS.cardBorder },
  perkItem: { alignItems: 'center', gap: TOKENS.perkGap },
  perkBadge: { width: TOKENS.perkSize, height: TOKENS.perkSize, borderRadius: RADIUS.round, alignItems: 'center', justifyContent: 'center' },
  perkLabel: { fontSize: TOKENS.perkFont, color: COLORS.textSecondary, fontWeight: '600' },
  railCard: { marginTop: SPACING.m, backgroundColor: COLORS.white, borderRadius: RADIUS.l, marginHorizontal: SPACING.l, paddingVertical: SPACING.l, shadowColor: COLORS.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: TOKENS.shadowOpacity, shadowRadius: TOKENS.shadowRadius, elevation: 1 },
  railHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.l },
  railTitle: { fontSize: TOKENS.railTitle, fontWeight: '700', color: COLORS.textPrimary },
  railLink: { fontSize: TOKENS.chipFont, fontWeight: '700', color: COLORS.primary },
  railList: { marginTop: SPACING.m },
});

export default React.memo(EmptyCartView);
