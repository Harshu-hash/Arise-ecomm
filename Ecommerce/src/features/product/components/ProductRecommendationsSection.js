import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '@constants/colors';
import { RADIUS, SPACING } from '@constants/spacing';
import { HorizontalProductRail } from '@shared/components';

const TABS = ['All', 'Similar', 'Picked For You'];

const dedupeById = items => {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (item?.id && !seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
};

const TabPill = React.memo(({ label, active, onSelect }) => {
  const handlePress = useCallback(() => onSelect(label), [label, onSelect]);
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={handlePress}
      style={[styles.tabPill, active && styles.tabPillActive]}
    >
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
});

/** Single unified recommendations card replacing duplicate similar-product & suggestion sections. */
const ProductRecommendationsSection = ({ similarProducts, suggestedProducts, onPressProduct }) => {
  const [activeTab, setActiveTab] = useState('All');

  const allItems = useMemo(
    () => dedupeById([...(similarProducts ?? []), ...(suggestedProducts ?? [])]),
    [similarProducts, suggestedProducts],
  );

  const visibleItems = useMemo(() => {
    if (activeTab === 'Similar') {
      return similarProducts ?? [];
    }
    if (activeTab === 'Picked For You') {
      return suggestedProducts ?? [];
    }
    return allItems;
  }, [activeTab, allItems, similarProducts, suggestedProducts]);

  const availableTabs = useMemo(
    () =>
      TABS.filter(tab => {
        if (tab === 'Similar') {
          return (similarProducts?.length ?? 0) > 0;
        }
        if (tab === 'Picked For You') {
          return (suggestedProducts?.length ?? 0) > 0;
        }
        return allItems.length > 0;
      }),
    [allItems.length, similarProducts, suggestedProducts],
  );

  if (allItems.length === 0) {
    return null;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>More to Explore</Text>
      {availableTabs.length > 1 ? (
        <View style={styles.tabRow}>
          {availableTabs.map(tab => (
            <TabPill key={tab} label={tab} active={activeTab === tab} onSelect={setActiveTab} />
          ))}
        </View>
      ) : null}
      <HorizontalProductRail
        data={visibleItems}
        showRating
        style={styles.rail}
        onPressItem={onPressProduct}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    marginBottom: SPACING.s,
    paddingVertical: SPACING.l,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, paddingHorizontal: SPACING.l },
  tabRow: { flexDirection: 'row', gap: SPACING.s, paddingHorizontal: SPACING.l, marginTop: SPACING.m },
  tabPill: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.round, paddingHorizontal: SPACING.m, paddingVertical: 6 },
  tabPillActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  tabText: { fontSize: 12.5, fontWeight: '600', color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.primary },
  rail: { marginTop: SPACING.m },
});

export default React.memo(ProductRecommendationsSection);
