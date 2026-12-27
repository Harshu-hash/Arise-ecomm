import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Share, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { skipToken } from '@reduxjs/toolkit/query';
import Icon from 'react-native-vector-icons/Feather';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { COLORS } from '@constants/colors';
import { RADIUS, SPACING } from '@constants/spacing';
import { StatusBarManager } from '@shared/components';
import PressableScale from '@shared/ui/PressableScale';
import FullScreenLoader from '@shared/loaders/FullScreenLoader';
import ErrorState from '@shared/ErrorState/ErrorState';
import { haptics } from '@utils/haptics';
import { useToast } from '@contexts/ToastContext';
import { useGetProductQuery, useGetRelatedProductsQuery } from '../api/product.query';
import { useAddWishlistItemMutation, useGetWishlistQuery, useRemoveWishlistItemMutation } from '@features/wishlist';
import { useAddCartItemMutation } from '@features/cart';
import { useGetProductReviewsQuery } from '@features/reviews';
import { useGetAddressesQuery, useGetServiceabilityQuery } from '@features/address';
import { selectIsAuthenticated } from '@features/auth';
import ProductHeroSection from '../components/ProductHeroSection';
import ProductDeliveryTrustCard from '../components/ProductDeliveryTrustCard';
import ProductInfoCard from '../components/ProductInfoCard';
import ProductReviewsSection from '../components/ProductReviewsSection';
import ProductRecommendationsSection from '../components/ProductRecommendationsSection';
import ProductModals from '../components/ProductModals';
import { deriveVariantState, formatEtaDate, formatINR } from '../utils/productPricing';

const REVIEW_PREVIEW_LIMIT = 5;
const NOT_FOUND_STATUS = 404;
const SPRING_PEAK = 1.3;
const SPRING_IN = { damping: 9, stiffness: 180 };
const SPRING_OUT = { damping: 12, stiffness: 200 };
const CTA_HEIGHT = 46;
const MIN_PAD = 12;
const MIN_PIN_OFFSET = 10;
const INITIAL_SLOT_TOP = 1e6;
const SCROLL_BOTTOM_PAD = 110;
const SCROLL_THROTTLE = 16;
const OVERLAY_Z = 5;
const HEADER_ICON_BACK = 22;
const HEADER_ICON_ACTION = 21;
const CTA_ICON_SIZE = 17;

const ProductDetailContent = ({ product, navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const toast = useToast();

  const { data: addressBook } = useGetAddressesQuery(undefined, { skip: !isAuthenticated });
  const deliveryAddress = addressBook?.items.find(item => item.id === route?.params?.selectedAddressId) ?? addressBook?.items.find(item => item.isDefault) ?? addressBook?.items[0];
  const { data: serviceability } = useGetServiceabilityQuery(deliveryAddress?.pincode ?? skipToken);
  const deliveryDate = formatEtaDate(serviceability?.serviceable ? serviceability.estimatedDeliveryDays : null, product.deliveryDate);

  const { data: reviewData } = useGetProductReviewsQuery({ productId: product.id, limit: REVIEW_PREVIEW_LIMIT }, { skip: !(product.reviewCount > 0) });
  const reviews = useMemo(() => reviewData?.items ?? [], [reviewData]);
  const distribution = reviewData?.summary?.distribution;
  const reviewPhotos = useMemo(() => reviews.flatMap(r => r.media.map(m => m.thumbnailUrl)), [reviews]);

  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(product.color);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedOptions, setSelectedOptions] = useState(() => ({ ...product.variants[0]?.attributes }));
  const [sizeError, setSizeError] = useState(false);
  const [addedToBag, setAddedToBag] = useState(false);
  const [priceAlertOn, setPriceAlertOn] = useState(false);
  const [sizeChartVisible, setSizeChartVisible] = useState(false);
  const [offersVisible, setOffersVisible] = useState(false);

  const variantState = useMemo(() => deriveVariantState({ product, selectedColor, selectedSize, selectedOptions }), [product, selectedColor, selectedSize, selectedOptions]);
  useEffect(() => setActiveImage(0), [variantState.activeVariant?.id]);

  const { data: wishlist } = useGetWishlistQuery();
  const [addWishlistItem, { isLoading: isAddingToWishlist }] = useAddWishlistItemMutation();
  const [removeWishlistItem, { isLoading: isRemovingFromWishlist }] = useRemoveWishlistItemMutation();
  const wishlisted = wishlist?.items.some(item => item.id === product.id) ?? false;
  const heartScale = useSharedValue(1);
  const heartAnimatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));
  const { data: related } = useGetRelatedProductsQuery(product.id);
  const [addCartItem, { isLoading: isAddingToCart }] = useAddCartItemMutation();

  const scrollY = useSharedValue(0);
  const viewH = useSharedValue(windowHeight);
  const slotTop = useSharedValue(INITIAL_SLOT_TOP);
  const pinOffset = Math.max(insets.bottom, MIN_PIN_OFFSET);
  const onScroll = useAnimatedScrollHandler(e => { scrollY.value = e.contentOffset.y; });
  const ctaStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: viewH.value - CTA_HEIGHT - pinOffset }],
    display: slotTop.value - scrollY.value >= viewH.value - CTA_HEIGHT - pinOffset ? 'flex' : 'none',
  }));
  useAnimatedReaction(
    () => slotTop.value - scrollY.value >= viewH.value - CTA_HEIGHT - pinOffset,
    (pinned, prev) => {
      if (prev !== null && pinned !== prev) {
        runOnJS(haptics[pinned ? 'medium' : 'selection'])();
      }
    },
  );

  const requireSize = useCallback(() => {
    if (product.sizes.length > 0 && !selectedSize) {
      setSizeError(true);
      return false;
    }
    setSizeError(false);
    if (variantState.activeVariant && variantState.activeVariant.stock <= 0) {
      toast.show('This size is out of stock.');
      return false;
    }
    return true;
  }, [product.sizes.length, selectedSize, toast, variantState.activeVariant]);

  const onAddToBag = useCallback(async () => {
    if (!requireSize()) { return; }
    if (addedToBag) {
      haptics.light();
      navigation?.navigate('Cart');
      return;
    }
    try {
      await addCartItem({ productId: product.id, variantId: variantState.cartVariant?.id, quantity: 1 }).unwrap();
      haptics.medium();
      setAddedToBag(true);
      toast.show('Added to cart', { icon: 'shopping-cart' });
    } catch (mutationError) {
      toast.show(mutationError.message || 'Could not add this product to cart.');
    }
  }, [addCartItem, addedToBag, navigation, product.id, requireSize, toast, variantState.cartVariant?.id]);

  const onBuyNow = useCallback(() => {
    if (!requireSize()) { return; }
    haptics.medium();
    navigation?.navigate('Checkout', {
      items: [{ id: product.id, name: `${product.brand} ${product.name}`, variant: variantState.variantLabel, qty: 1, price: variantState.price, mrp: variantState.mrp, image: variantState.gallery[0] || product.image }],
    });
  }, [navigation, product.brand, product.id, product.image, product.name, requireSize, variantState]);

  const onShare = useCallback(() => {
    Share.share({ message: `${product.brand} ${product.name} - ${formatINR(variantState.price)}\narise://products/${product.id}`, url: variantState.gallery[0] || product.image }).catch(() => {});
  }, [product.brand, product.id, product.image, product.name, variantState.gallery, variantState.price]);

  const toggleWishlist = useCallback(async () => {
    if (isAddingToWishlist || isRemovingFromWishlist) { return; }
    const next = !wishlisted;
    haptics[next ? 'medium' : 'light']();
    heartScale.value = withSpring(SPRING_PEAK, SPRING_IN, () => { heartScale.value = withSpring(1, SPRING_OUT); });
    try {
      await (next ? addWishlistItem(product.id) : removeWishlistItem(product.id)).unwrap();
      toast.show(next ? 'Saved to wishlist' : 'Removed from wishlist', { icon: next ? 'heart' : 'heart-off' });
    } catch (mutationError) {
      toast.show(mutationError.message || 'Could not update your wishlist.');
    }
  }, [addWishlistItem, heartScale, isAddingToWishlist, isRemovingFromWishlist, product.id, removeWishlistItem, toast, wishlisted]);

  const togglePriceAlert = useCallback(() => {
    setPriceAlertOn(on => {
      const next = !on;
      haptics.selection();
      toast.show(next ? "We'll notify you when the price drops" : 'Price alert removed', { icon: next ? 'bell' : 'bell-off' });
      return next;
    });
  }, [toast]);

  const handleSelectColor = useCallback(color => { setSelectedColor(color); haptics.selection(); toast.show(`Colour: ${color}`); }, [toast]);
  const handleSelectOption = useCallback((code, value) => setSelectedOptions(cur => ({ ...cur, [code]: value })), []);
  const handleSelectSize = useCallback(size => { setSelectedSize(size); setSizeError(false); }, []);
  const handleBack = useCallback(() => navigation?.goBack(), [navigation]);
  const handleSearch = useCallback(() => navigation?.navigate('Search'), [navigation]);
  const handleCart = useCallback(() => navigation?.navigate('Cart'), [navigation]);
  const openProduct = useCallback(p => navigation?.push('ProductDetail', { product: p }), [navigation]);
  const handleAddressChange = useCallback(() => { haptics.selection(); navigation?.navigate('SavedAddresses', { selectMode: true, returnScreen: 'ProductDetail', returnParams: { productId: product.id } }); }, [navigation, product.id]);
  const handleViewReviews = useCallback(() => { haptics.selection(); navigation?.navigate('Reviews', { productId: product.id, productName: product.name }); }, [navigation, product.id, product.name]);
  const handleViewQuestions = useCallback(() => { haptics.selection(); navigation?.navigate('QuestionsAnswers', { productId: product.id, productName: product.name }); }, [navigation, product.id, product.name]);
  const openSizeChart = useCallback(() => { haptics.selection(); setSizeChartVisible(true); }, []);
  const closeSizeChart = useCallback(() => setSizeChartVisible(false), []);
  const openOffers = useCallback(() => { haptics.selection(); setOffersVisible(true); }, []);
  const closeOffers = useCallback(() => setOffersVisible(false), []);
  const handleScrollLayout = useCallback(e => { viewH.value = e.nativeEvent.layout.height; }, [viewH]);
  const handleSlotLayout = useCallback(e => { slotTop.value = e.nativeEvent.layout.y + SPACING.m; }, [slotTop]);

  const ctaButtons = (
    <>
      <PressableScale disabled={isAddingToCart} haptic={false} onPress={onAddToBag} style={[styles.ctaBtn, styles.addBagBtn]}>
        <Icon name="shopping-bag" size={CTA_ICON_SIZE} color={COLORS.textPrimary} />
        <Text style={styles.ctaText}>{isAddingToCart ? 'Adding...' : addedToBag ? 'Go to Bag' : 'Add to Bag'}</Text>
      </PressableScale>
      <PressableScale haptic={false} onPress={onBuyNow} style={[styles.ctaBtn, styles.buyNowBtn]}>
        <Icon name="zap" size={CTA_ICON_SIZE} color={COLORS.textPrimary} />
        <Text style={styles.ctaText}>Buy Now</Text>
      </PressableScale>
    </>
  );

  return (
    <View style={styles.container}>
      <StatusBarManager barStyle="dark-content" themeColor={COLORS.surface} />
      <View style={[styles.header, { paddingTop: Math.max(insets.top, MIN_PAD) }]}>
        <TouchableOpacity onPress={handleBack} style={styles.headerBtn}><Icon name="arrow-left" size={HEADER_ICON_BACK} color={COLORS.textPrimary} /></TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{[product.brand, product.name].filter(Boolean).join(' · ')}</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={handleSearch} style={styles.headerBtn}><Icon name="search" size={HEADER_ICON_ACTION} color={COLORS.textPrimary} /></TouchableOpacity>
          <TouchableOpacity onPress={handleCart} style={styles.headerBtn}><Icon name="shopping-bag" size={HEADER_ICON_ACTION} color={COLORS.textPrimary} />{addedToBag ? <View style={styles.bagDot} /> : null}</TouchableOpacity>
        </View>
      </View>

      <View style={styles.flex}>
        <Animated.ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent} scrollEventThrottle={SCROLL_THROTTLE} onScroll={onScroll} onLayout={handleScrollLayout}>
          <ProductHeroSection product={product} gallery={variantState.gallery} activeImage={activeImage} onChangeImage={setActiveImage} price={variantState.price} mrp={variantState.mrp} discountPct={variantState.discountPct} campaign={variantState.campaign} colours={variantState.colours} selectedColor={selectedColor} onSelectColor={handleSelectColor} options={variantState.options} selectedOptions={selectedOptions} onSelectOption={handleSelectOption} selectedSize={selectedSize} sizeError={sizeError} onSelectSize={handleSelectSize} onOpenSizeChart={openSizeChart} onOpenOffers={openOffers} priceAlertOn={priceAlertOn} onTogglePriceAlert={togglePriceAlert} wishlisted={wishlisted} heartAnimatedStyle={heartAnimatedStyle} onToggleWishlist={toggleWishlist} onShare={onShare} />
          <View style={styles.ctaSlotWrap} onLayout={handleSlotLayout}><View style={styles.ctaRow}>{ctaButtons}</View></View>
          <ProductDeliveryTrustCard deliveryAddress={deliveryAddress} deliveryDate={deliveryDate} onChangeAddress={handleAddressChange} />
          <ProductInfoCard product={product} />
          <ProductReviewsSection product={product} reviews={reviews} distribution={distribution} reviewPhotos={reviewPhotos} onViewReviews={handleViewReviews} onViewQuestions={handleViewQuestions} />
          <ProductRecommendationsSection similarProducts={related?.similar} suggestedProducts={related?.suggested} onPressProduct={openProduct} />
        </Animated.ScrollView>

        <Animated.View style={[styles.ctaOverlay, ctaStyle]} pointerEvents="box-none">
          <View style={[styles.ctaBackdrop, { height: CTA_HEIGHT + SPACING.s + pinOffset }]} pointerEvents="none" />
          <View style={styles.ctaRowFixed}>{ctaButtons}</View>
        </Animated.View>
      </View>

      <ProductModals sizeChart={product.sizeChart} sizes={product.sizes} selectedSize={selectedSize} sizeChartVisible={sizeChartVisible} onCloseSizeChart={closeSizeChart} offersVisible={offersVisible} onCloseOffers={closeOffers} />
    </View>
  );
};

const ProductDetailScreen = ({ route, navigation }) => {
  const productId = route?.params?.productId || route?.params?.product?.id;
  const { data: product, error, isLoading, refetch } = useGetProductQuery(productId, { skip: !productId });
  if (!productId) { return <ErrorState title="Product unavailable" message="This product link is incomplete. Return to the catalog and try again." />; }
  if (isLoading) { return <FullScreenLoader message="Loading product..." />; }
  if (error || !product) { return <ErrorState title={error?.status === NOT_FOUND_STATUS ? 'Product not found' : undefined} message={error?.message} onRetry={refetch} />; }
  return <ProductDetailContent product={product} navigation={navigation} route={route} />;
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.mutedBg },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, paddingHorizontal: SPACING.s, paddingBottom: SPACING.s, borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder },
  headerTitle: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginHorizontal: SPACING.s },
  headerRight: { flexDirection: 'row' },
  headerBtn: { padding: SPACING.s },
  bagDot: { position: 'absolute', top: 6, right: 6, width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.primary },
  scrollContent: { paddingBottom: SCROLL_BOTTOM_PAD },
  ctaSlotWrap: { backgroundColor: COLORS.white, paddingHorizontal: SPACING.l, paddingTop: SPACING.m, paddingBottom: SPACING.l, marginBottom: SPACING.s },
  ctaRow: { flexDirection: 'row', gap: SPACING.m, height: CTA_HEIGHT },
  ctaOverlay: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: OVERLAY_Z, elevation: OVERLAY_Z },
  ctaBackdrop: { position: 'absolute', top: -SPACING.s, left: 0, right: 0, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.cardBorder },
  ctaRowFixed: { flexDirection: 'row', gap: SPACING.m, paddingHorizontal: SPACING.l, height: CTA_HEIGHT },
  ctaBtn: { flex: 1, height: CTA_HEIGHT, borderRadius: RADIUS.s, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.s },
  addBagBtn: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  buyNowBtn: { backgroundColor: COLORS.ctaGold },
  ctaText: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
});

export default ProductDetailScreen;
