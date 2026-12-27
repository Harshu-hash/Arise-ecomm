import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '@constants/colors';
import { RADIUS, SPACING } from '@constants/spacing';

const HEADING_LINE = /^[A-Z][A-Z0-9 &,'’/-]{3,}$/;

/** Structured product specifications, story/fit/care details, and collapsible compliance info. */
const ProductInfoCard = ({ product }) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const toggleMore = useCallback(() => setMoreOpen(open => !open), []);

  const hasSpecs = product.specifications?.length > 0;
  const hasFit = Boolean(product.fit || product.modelInfo);
  const hasMore = Boolean(product.productCode || product.manufacturer || product.countryOfOrigin);

  if (!hasSpecs && !product.description && !hasFit && !product.care && !hasMore) {
    return null;
  }

  return (
    <View style={styles.card}>
      {hasSpecs ? (
        <View style={styles.block}>
          <Text style={styles.cardTitle}>Product Highlights</Text>
          <View style={styles.specTable}>
            {product.specifications.map((row, i) => (
              <View
                key={`${row.label}-${i}`}
                style={[styles.specRow, i === product.specifications.length - 1 && styles.specRowLast]}
              >
                <Text style={styles.specLabel}>{row.label}</Text>
                <Text style={styles.specValue}>{row.value}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {product.description ? (
        <View style={[styles.block, hasSpecs && styles.blockDivider]}>
          <Text style={styles.subTitle}>Product Details</Text>
          {product.description
            .split(/\n+/)
            .map(line => line.trim())
            .filter(Boolean)
            .map((line, i) => (
              <Text key={i} style={HEADING_LINE.test(line) ? styles.descHeading : styles.bodyText}>
                {line}
              </Text>
            ))}
        </View>
      ) : null}

      {hasFit ? (
        <View style={[styles.block, styles.blockDivider]}>
          <Text style={styles.subTitle}>Size &amp; Fit</Text>
          <Text style={styles.bodyText}>
            {[product.fit && `Fit: ${product.fit}`, product.modelInfo].filter(Boolean).join('\n')}
          </Text>
        </View>
      ) : null}

      {product.care ? (
        <View style={[styles.block, styles.blockDivider]}>
          <Text style={styles.subTitle}>Material &amp; Care</Text>
          <Text style={styles.bodyText}>{product.care}</Text>
        </View>
      ) : null}

      {hasMore ? (
        <View style={[styles.block, styles.blockDivider]}>
          <TouchableOpacity activeOpacity={0.75} onPress={toggleMore} style={styles.moreHeader}>
            <Text style={styles.subTitle}>More Information</Text>
            <Icon name={moreOpen ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
          {moreOpen ? (
            <View style={styles.moreBody}>
              {product.productCode ? <Text style={styles.bodyText}>{`Product Code: ${product.productCode}`}</Text> : null}
              {product.manufacturer ? (
                <>
                  <Text style={styles.moreLabel}>Manufacturer &amp; Packer</Text>
                  <Text style={styles.bodyText}>{product.manufacturer}</Text>
                </>
              ) : null}
              {product.countryOfOrigin ? (
                <>
                  <Text style={styles.moreLabel}>Country of Origin</Text>
                  <Text style={styles.bodyText}>{product.countryOfOrigin}</Text>
                </>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    marginBottom: SPACING.s,
    padding: SPACING.l,
  },
  block: { paddingVertical: SPACING.xs },
  blockDivider: { marginTop: SPACING.m, paddingTop: SPACING.m, borderTopWidth: 1, borderTopColor: COLORS.cardBorder },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: SPACING.m },
  subTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  descHeading: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, color: COLORS.textPrimary, marginTop: SPACING.s },
  bodyText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  specTable: { borderWidth: 1, borderColor: COLORS.cardBorder, borderRadius: RADIUS.m, overflow: 'hidden' },
  specRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder },
  specRowLast: { borderBottomWidth: 0 },
  specLabel: { width: '40%', fontSize: 12.5, color: COLORS.textSecondary, backgroundColor: COLORS.mutedBg, padding: SPACING.m },
  specValue: { flex: 1, fontSize: 12.5, fontWeight: '600', color: COLORS.textPrimary, padding: SPACING.m },
  moreHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  moreBody: { marginTop: SPACING.s },
  moreLabel: { fontSize: 12.5, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.s },
});

export default React.memo(ProductInfoCard);
