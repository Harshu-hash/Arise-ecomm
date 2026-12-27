const PERCENT_FACTOR = 100;
const MS_PER_DAY = 86400000;

export const formatINR = n => `₹${Number(n).toLocaleString('en-IN')}`;

export const formatEtaDate = (etaDays, fallbackDate) =>
  etaDays
    ? new Date(Date.now() + etaDays * MS_PER_DAY).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      })
    : fallbackDate;

export const pctOff = item =>
  item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * PERCENT_FACTOR) : 0;

export const BANK_OFFERS = [
  {
    id: 'o1',
    icon: 'credit-card',
    title: '10% off up to ₹150',
    text: 'On HDFC Bank Credit Card EMI transactions, min spend ₹5,000',
  },
  {
    id: 'o2',
    icon: 'tag',
    title: 'Get extra 5% off',
    text: 'Apply coupon EXTRA5 at checkout, valid on this product',
  },
  {
    id: 'o3',
    icon: 'repeat',
    title: 'No Cost EMI',
    text: 'Available on orders above ₹3,000. EMI starts at ₹305/month',
  },
];

export function deriveVariantState({ product, selectedColor, selectedSize, selectedOptions }) {
  const options = product.options ?? [];
  const variantMatches = v =>
    (!v.size || v.size === selectedSize) &&
    options.every(o => v.attributes?.[o.code] === selectedOptions[o.code]) &&
    (!v.color || !selectedColor || v.color === selectedColor);

  const activeVariant =
    selectedSize || (options.length > 0 && product.sizes.length === 0)
      ? product.variants.find(variantMatches) ?? null
      : null;

  const cartVariant =
    activeVariant ??
    product.variants.find(v => !v.size && (!v.color || v.color === selectedColor)) ??
    null;

  const price = activeVariant?.price ?? product.price;
  const mrp = activeVariant?.mrp ?? product.mrp;
  const campaign = activeVariant ? activeVariant.campaign : product.campaign;
  const productImages = product.images?.length ? product.images : [product.image].filter(Boolean);
  const gallery = activeVariant?.images.length ? activeVariant.images : productImages;

  const colours = [
    ...new Map(
      product.variants
        .filter(v => v.color)
        .map(v => [v.color, { name: v.color, image: v.images[0] || productImages[0] }]),
    ).values(),
  ];

  const discountPct =
    product.discountPct || (mrp > price ? Math.round(((mrp - price) / mrp) * PERCENT_FACTOR) : 0);

  const variantLabel = [
    selectedColor,
    ...options.map(o => selectedOptions[o.code]),
    selectedSize && `Size ${selectedSize}`,
  ]
    .filter(Boolean)
    .join(', ');

  return {
    options,
    activeVariant,
    cartVariant,
    price,
    mrp,
    campaign,
    gallery,
    colours,
    discountPct,
    variantLabel,
  };
}
