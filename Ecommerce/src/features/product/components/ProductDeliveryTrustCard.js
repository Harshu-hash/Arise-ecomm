import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { COLORS } from '@constants/colors';
import { RADIUS, SPACING } from '@constants/spacing';

const ASSURANCES = [
  { id: 'cod', icon: 'credit-card', label: 'Pay on Delivery', color: COLORS.primary, bg: COLORS.primaryLight },
  { id: 'returns', icon: 'rotate-ccw', label: '7-Day Returns', color: COLORS.warning, bg: COLORS.etaGoldLight },
  { id: 'genuine', icon: 'shield', label: '100% Genuine', color: COLORS.ratingGreen, bg: COLORS.ratingGreenBg },
];

/** Unified delivery address, shipping ETA, and service/trust assurance card (no duplicate blocks). */
const ProductDeliveryTrustCard = ({ deliveryAddress, deliveryDate, onChangeAddress }) => (
  <View style={styles.card}>
    <View style={styles.headerRow}>
      <Text style={styles.cardTitle}>Delivery &amp; Services</Text>
      <TouchableOpacity activeOpacity={0.8} onPress={onChangeAddress}>
        <Text style={styles.changeText}>{deliveryAddress ? 'Change' : 'Select'}</Text>
      </TouchableOpacity>
    </View>

    <TouchableOpacity activeOpacity={0.8} style={styles.addressRow} onPress={onChangeAddress}>
      <View style={styles.pinCircle}>
        <Icon name="map-pin" size={15} color={COLORS.primary} />
      </View>
      <View style={styles.addressBody}>
        <Text style={styles.addressTitle} numberOfLines={1}>
          {deliveryAddress ? `${deliveryAddress.name}, ${deliveryAddress.pincode}` : 'Select delivery address'}
        </Text>
        <Text style={styles.addressSub} numberOfLines={1}>
          {deliveryAddress?.address || 'Tap to check estimated delivery date'}
        </Text>
      </View>
      <Icon name="chevron-right" size={18} color={COLORS.textTertiary} />
    </TouchableOpacity>

    {deliveryDate ? (
      <View style={styles.etaBox}>
        <Icon name="truck" size={16} color={COLORS.ratingGreen} />
        <Text style={styles.etaText}>
          {'Free standard delivery by '}
          <Text style={styles.etaBold}>{deliveryDate}</Text>
        </Text>
      </View>
    ) : null}

    <View style={styles.assuranceRow}>
      {ASSURANCES.map(item => (
        <View key={item.id} style={styles.assuranceItem}>
          <View style={[styles.assuranceIcon, { backgroundColor: item.bg }]}>
            <Icon name={item.icon} size={15} color={item.color} />
          </View>
          <Text style={styles.assuranceText}>{item.label}</Text>
        </View>
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    marginBottom: SPACING.s,
    padding: SPACING.l,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.m },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  changeText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.m,
    padding: SPACING.m,
    borderRadius: RADIUS.m,
    backgroundColor: COLORS.mutedBg,
  },
  pinCircle: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.round,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressBody: { flex: 1 },
  addressTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  addressSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  etaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s,
    marginTop: SPACING.m,
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.s + 2,
    borderRadius: RADIUS.s,
    backgroundColor: COLORS.ratingGreenBg,
  },
  etaText: { fontSize: 12.5, color: COLORS.textPrimary },
  etaBold: { fontWeight: '700', color: COLORS.ratingGreen },
  assuranceRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: SPACING.l,
    paddingTop: SPACING.m,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
  },
  assuranceItem: { alignItems: 'center', gap: 5 },
  assuranceIcon: { width: 32, height: 32, borderRadius: RADIUS.round, alignItems: 'center', justifyContent: 'center' },
  assuranceText: { fontSize: 11.5, fontWeight: '600', color: COLORS.textSecondary },
});

export default React.memo(ProductDeliveryTrustCard);
