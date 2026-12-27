import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '../../../constants/colors';
import { SPACING } from '../../../constants/spacing';
import { StatusBarManager, TopBrandTabs, HeaderAnimationOverlay, GlassBackdrop } from '../../../shared/components';
import FullScreenLoader from '../../../shared/loaders/FullScreenLoader';
import ErrorState from '../../../shared/ErrorState/ErrorState';
import OfferThemeSection from '../components/OfferThemeSection';
import { useGetPromotionsQuery } from '../api/offers.api';

const PREVIEW_ITEMS = 3; // a taste only; "See All" or a tap opens the deal with every product

const OffersScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { data, isLoading, error, refetch } = useGetPromotionsQuery();

  if (isLoading) return <FullScreenLoader message="Loading offers..." />;
  if (error && !data) return <ErrorState message={error.message} onRetry={refetch} />;

  const openHome = tab => {
    if (tab.id !== 'arise') return;
    if (navigation?.canGoBack()) navigation.goBack();
    else navigation?.navigate('MainTabs', { screen: 'Home' });
  };
  const openDeal = section => item =>
    navigation?.navigate('DealDetail', {
      dealId: section.id,
      deal: {
        id: section.id,
        productId: item.productId,
        label: item.label,
        value: item.bannerText,
        image: item.image,
        tag: section.tag,
        section: section.title,
        accent: section.accent,
      },
    });

  return (
    <View style={styles.container}>
      <StatusBarManager barStyle="light-content" themeColor={COLORS.offerRed} />
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) }]}>
        <HeaderAnimationOverlay theme={data?.headerAnimation ?? 'NONE'} />
        <TopBrandTabs
          tabs={data?.brandTabs || []}
          activeId="value365"
          onSelect={openHome}
        />
        <TouchableOpacity style={styles.search} onPress={() => navigation?.navigate('Search')}>
          <GlassBackdrop tint="dark" />
          <Icon name="search" size={20} color={COLORS.white} />
          <Text style={styles.searchText}>Search products and offers</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>ARISE DEALS</Text>
          <Text style={styles.heroSubtitle}>Server-verified prices and eligibility</Text>
        </View>
        {data?.items?.length ? null : (
          <Text style={styles.emptyText}>No deals are live right now. Check back soon.</Text>
        )}
        {(data?.items || []).map(section => (
          <OfferThemeSection
            key={section.id}
            title={section.title}
            items={section.items.slice(0, PREVIEW_ITEMS)}
            variant={section.variant}
            gradient={section.gradient}
            backgroundImage={section.backgroundImageUrl}
            countdownText={section.tag === 'FLASH DEAL' ? 'Limited time' : undefined}
            onPressItem={openDeal(section)}
            onPressHeader={() => openDeal(section)(section.items[0] ?? {})}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  emptyText: { textAlign: 'center', color: COLORS.textSecondary, fontSize: 14, marginTop: 60 },
  header: { backgroundColor: COLORS.offerRed, paddingBottom: SPACING.m, overflow: 'hidden' },
  search: {
    height: 44,
    marginHorizontal: SPACING.l,
    marginTop: SPACING.m,
    paddingHorizontal: SPACING.l,
    borderRadius: 24,
    backgroundColor: 'transparent',
    borderWidth: 1.25,
    borderColor: 'rgba(255, 255, 255, 0.65)',
    borderTopColor: 'rgba(255, 255, 255, 0.88)',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s,
  },
  searchText: { color: 'rgba(255, 255, 255, 0.92)', fontSize: 14, fontWeight: '500' },
  content: { paddingBottom: SPACING.xxl },
  hero: { backgroundColor: COLORS.offerRed, alignItems: 'center', padding: SPACING.xl },
  heroTitle: { color: COLORS.white, fontSize: 30, fontWeight: '900' },
  heroSubtitle: { color: COLORS.white, marginTop: SPACING.xs, opacity: 0.9 },
});

export default OffersScreen;
