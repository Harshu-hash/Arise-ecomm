import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '@constants/colors';
import { RADIUS, SPACING } from '@constants/spacing';
import { BottomSheetModal } from '@shared/components';
import { BANK_OFFERS } from '../utils/productPricing';

/** Bottom sheets for Size Chart and Available Bank/Coupon Offers. */
const ProductModals = ({
  sizeChart,
  sizes,
  selectedSize,
  sizeChartVisible,
  onCloseSizeChart,
  offersVisible,
  onCloseOffers,
}) => (
  <>
    <BottomSheetModal visible={sizeChartVisible} onClose={onCloseSizeChart}>
      {sizeChart ? (
        <View style={styles.sheetContent}>
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>{sizeChart.name || 'Size Chart'}</Text>
          <Text style={styles.sheetSubtitle}>
            {sizeChart.unit ? `All measurements are in ${sizeChart.unit}` : 'All measurements as listed by the seller'}
          </Text>
          <View style={styles.chartTable}>
            <View style={[styles.chartRow, styles.chartHeaderRow]}>
              {sizeChart.columns.map((column, i) => (
                <Text key={i} style={[styles.chartCell, styles.chartHeaderCell]}>
                  {column}
                </Text>
              ))}
            </View>
            {sizeChart.rows
              .filter(row => sizes.includes(row[0]))
              .map(row => (
                <View key={row[0]} style={[styles.chartRow, row[0] === selectedSize && styles.chartRowActive]}>
                  {row.map((cell, i) => (
                    <Text key={i} style={styles.chartCell}>
                      {cell}
                    </Text>
                  ))}
                </View>
              ))}
          </View>
        </View>
      ) : null}
    </BottomSheetModal>

    <BottomSheetModal visible={offersVisible} onClose={onCloseOffers}>
      <View style={styles.sheetContent}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetTitle}>Available Offers</Text>
        {BANK_OFFERS.map(offer => (
          <View key={offer.id} style={styles.offerRow}>
            <View style={styles.offerIcon}>
              <Icon name={offer.icon} size={18} color={COLORS.primary} />
            </View>
            <View style={styles.offerBody}>
              <Text style={styles.offerTitle}>{offer.title}</Text>
              <Text style={styles.offerText}>{offer.text}</Text>
            </View>
          </View>
        ))}
      </View>
    </BottomSheetModal>
  </>
);

const styles = StyleSheet.create({
  sheetContent: { padding: SPACING.l },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: SPACING.m },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  sheetSubtitle: { fontSize: 12.5, color: COLORS.textSecondary, marginTop: 2, marginBottom: SPACING.m },
  chartTable: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.m, overflow: 'hidden' },
  chartRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder },
  chartHeaderRow: { backgroundColor: COLORS.mutedBg },
  chartRowActive: { backgroundColor: COLORS.primaryLight },
  chartCell: { flex: 1, textAlign: 'center', paddingVertical: SPACING.s + 2, fontSize: 12.5, color: COLORS.textPrimary },
  chartHeaderCell: { fontWeight: '700' },
  offerRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.m, paddingVertical: SPACING.m, borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder },
  offerIcon: { width: 38, height: 38, borderRadius: RADIUS.round, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  offerBody: { flex: 1 },
  offerTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  offerText: { fontSize: 12.5, color: COLORS.textSecondary, marginTop: 2 },
});

export default React.memo(ProductModals);
