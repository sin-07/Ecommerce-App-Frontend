import type { Product } from '../constants/types';

export const FREE_DELIVERY_THRESHOLD = 15000;
export const STANDARD_DELIVERY_FEE = 150;

export type DeliveryReason = 'empty' | 'egg_only' | 'above_threshold' | 'below_threshold';

export type DeliveryInfo = {
  deliveryFee: number;
  isFree: boolean;
  isEggOnly: boolean;
  hasNonEggItems: boolean;
  amountRemainingForFreeDelivery: number;
  progressRatio: number;
  reason: DeliveryReason;
};

export type PricingTier = {
  minQty: number;
  unitPrice: number;
  label: string;
};

const round2 = (value: number) => Math.round(value * 100) / 100;

export const isEggCategory = (category?: string | null): boolean => {
  const normalized = String(category || '').trim();
  if (!normalized) return false;
  return /\beggs?\b/i.test(normalized);
};

export const isEggCartItem = (item?: { category?: string; product?: Product | string | null } | null): boolean => {
  if (!item || typeof item !== 'object') return false;
  const productCategory =
    typeof item.product === 'object' && item.product ? item.product.category : undefined;
  return isEggCategory(productCategory || item.category);
};

export const getDeliveryInfo = (
  items: Array<{ category?: string; product?: Product | string | null }> = [],
  subtotal = 0
): DeliveryInfo => {
  const valid = (Array.isArray(items) ? items : []).filter((item) => Boolean(item && item.product));
  if (valid.length === 0) {
    return {
      deliveryFee: 0,
      isFree: true,
      isEggOnly: false,
      hasNonEggItems: false,
      amountRemainingForFreeDelivery: FREE_DELIVERY_THRESHOLD,
      progressRatio: 0,
      reason: 'empty'
    };
  }

  const isEggOnly = valid.every(isEggCartItem);
  if (isEggOnly) {
    return {
      deliveryFee: 0,
      isFree: true,
      isEggOnly: true,
      hasNonEggItems: false,
      amountRemainingForFreeDelivery: 0,
      progressRatio: 1,
      reason: 'egg_only'
    };
  }

  const cleanSubtotal = Math.max(0, round2(Number(subtotal) || 0));
  if (cleanSubtotal >= FREE_DELIVERY_THRESHOLD) {
    return {
      deliveryFee: 0,
      isFree: true,
      isEggOnly: false,
      hasNonEggItems: true,
      amountRemainingForFreeDelivery: 0,
      progressRatio: 1,
      reason: 'above_threshold'
    };
  }

  const remaining = round2(Math.max(0, FREE_DELIVERY_THRESHOLD - cleanSubtotal));
  const progressRatio = Math.min(1, Math.max(0, cleanSubtotal / FREE_DELIVERY_THRESHOLD));

  return {
    deliveryFee: STANDARD_DELIVERY_FEE,
    isFree: false,
    isEggOnly: false,
    hasNonEggItems: true,
    amountRemainingForFreeDelivery: remaining,
    progressRatio,
    reason: 'below_threshold'
  };
};

export const getPricingTiers = (product?: Product | null): PricingTier[] => {
  if (!product || typeof product !== 'object') {
    return [{ minQty: 1, unitPrice: 0, label: '1+ units' }];
  }
  const moq = Math.max(1, product.minOrderQuantity || 1);
  const basePrice = Number(product.price || 0);

  const secondQty = Math.max(moq + 5, moq * 5);
  const thirdQty = Math.max(moq + 10, moq * 10);

  return [
    { minQty: moq, unitPrice: round2(basePrice), label: `${moq}+ units` },
    { minQty: secondQty, unitPrice: round2(basePrice * 0.95), label: `${secondQty}+ units` },
    { minQty: thirdQty, unitPrice: round2(basePrice * 0.9), label: `${thirdQty}+ units` }
  ];
};

export const getTieredUnitPrice = (product?: Product | null, quantity?: number): number => {
  const tiers = getPricingTiers(product);
  const qty = Math.max(1, Number(quantity) || 1);

  let selected = tiers[0]?.unitPrice ?? 0;
  for (const tier of tiers) {
    if (qty >= tier.minQty) {
      selected = tier.unitPrice;
    }
  }

  return selected;
};

export const getLinePricing = (product?: Product | null, quantity?: number) => {
  const qty = Math.max(1, Number(quantity) || 1);
  const baseUnit = Number(product?.price || 0);
  const unitPrice = getTieredUnitPrice(product, qty);
  const subtotal = round2(unitPrice * qty);
  const savings = round2(Math.max(0, (baseUnit - unitPrice) * qty));

  return {
    unitPrice,
    subtotal,
    savings
  };
};
