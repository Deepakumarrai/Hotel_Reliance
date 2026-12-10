"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface RoomPriceRules {
  base: number;
  weekend: number;
  peak: number;
  extraAdult: number;
  extraBed: number;
}

export type PricingMap = Record<string, RoomPriceRules>;

const PRICING_STORAGE_KEY = "hr_room_pricing_v2";

export const DEFAULT_PRICING: PricingMap = {};

/**
 * Finds room pricing rules for a given room slug from backend-fetched pricing map.
 */
export function findRulesForSlug(prices: PricingMap, slug: string): RoomPriceRules | null {
  if (!slug || !prices || typeof prices !== "object" || Object.keys(prices).length === 0) return null;

  const s = slug.toLowerCase().trim();
  const stripped = s.replace(/-room$/, "").replace(/-suite$/, "");
  const withRoom = stripped + "-room";

  if (prices[s]?.base) return prices[s];
  if (prices[stripped]?.base) return prices[stripped];
  if (prices[withRoom]?.base) return prices[withRoom];

  // Cross-reference fallbacks between legacy catalog slugs & current Deluxe room slugs
  if ((s === "single" || s === "single-room" || s === "deluxe" || s === "deluxe-room" || s === "king") && prices["deluxe-king"]?.base) {
    return prices["deluxe-king"];
  }
  if ((s === "double" || s === "double-room" || s === "executive" || s === "executive-room" || s === "twin") && prices["deluxe-twin"]?.base) {
    return prices["deluxe-twin"];
  }
  if ((s === "triple" || s === "triple-room" || s === "family" || s === "family-suite" || s === "premium") && prices["deluxe-triple"]?.base) {
    return prices["deluxe-triple"];
  }

  return null;
}

/**
 * Standalone helper — reads cached backend pricing from localStorage or uses backend room fallbackPrice.
 */
export function getRoomPrice(slug: string, fallbackPrice?: number | null): number {
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(PRICING_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object") {
          const rules = findRulesForSlug(parsed, slug);
          if (rules && Number(rules.base) > 0) return Number(rules.base);
        }
      }
    } catch {}
  }
  if (typeof fallbackPrice === "number" && fallbackPrice > 0) return fallbackPrice;
  return 0;
}

const RoomPricingContext = createContext<{
  prices: PricingMap;
  loading: boolean;
  getRoomPrice: (slug: string, fallbackPrice?: number | null) => number;
  getRoomRules: (slug: string, fallbackPrice?: number | null) => RoomPriceRules;
  calculateStayTotal: (
    slug: string,
    checkIn: string,
    checkOut: string,
    adults?: number,
    children?: number,
    fallbackPrice?: number | null
  ) => {
    nights: number;
    nightlyPrice: number;
    baseAmount: number;
    taxAmount: number;
    taxRate: number;
    extraGuestAmount: number;
    totalAmount: number;
  };
}>({
  prices: {},
  loading: true,
  getRoomPrice: (slug, fallback) => getRoomPrice(slug, fallback),
  getRoomRules: (slug, fallback) => {
    const base = typeof fallback === "number" && fallback > 0 ? fallback : 0;
    return { base, weekend: base, peak: base, extraAdult: 800, extraBed: 1000 };
  },
  calculateStayTotal: (slug, _ci, _co, _a, _c, fallback) => {
    const base = typeof fallback === "number" && fallback > 0 ? fallback : 0;
    return {
      nights: 1,
      nightlyPrice: base,
      baseAmount: base,
      taxAmount: Math.round(base * 0.12 * 100) / 100,
      taxRate: 0.12,
      extraGuestAmount: 0,
      totalAmount: Math.round(base * 1.12 * 100) / 100,
    };
  },
});

export function RoomPricingProvider({ children }: { children: React.ReactNode }) {
  const [prices, setPrices] = useState<PricingMap>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(PRICING_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
            return parsed;
          }
        }
      } catch {}
    }
    return {};
  });
  const [loading, setLoading] = useState(true);

  const fetchPricing = async () => {
    try {
      const res = await fetch("/api/pricing", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data?.success && data.prices && typeof data.prices === "object" && Object.keys(data.prices).length > 0) {
          setPrices(data.prices);
          try {
            if (typeof window !== "undefined") {
              localStorage.setItem(PRICING_STORAGE_KEY, JSON.stringify(data.prices));
            }
          } catch {}
        }
      }
    } catch {
      // Use cached prices silently
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPricing();

    const handleUpdate = () => {
      try {
        const cached = localStorage.getItem(PRICING_STORAGE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && Object.keys(parsed).length > 0) {
            setPrices(parsed);
          }
        }
      } catch {}
      fetchPricing();
    };

    window.addEventListener("room-pricing-updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    window.addEventListener("focus", handleUpdate);

    return () => {
      window.removeEventListener("room-pricing-updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("focus", handleUpdate);
    };
  }, []);

  const getRoomPriceFromState = (slug: string, fallbackPrice?: number | null): number => {
    const rules = findRulesForSlug(prices, slug);
    if (rules && Number(rules.base) > 0) return Number(rules.base);
    if (typeof fallbackPrice === "number" && fallbackPrice > 0) return fallbackPrice;
    return 0;
  };

  const getRoomRules = (slug: string, fallbackPrice?: number | null): RoomPriceRules => {
    const rules = findRulesForSlug(prices, slug);
    if (rules && Number(rules.base) > 0) return rules;

    const base = typeof fallbackPrice === "number" && fallbackPrice > 0 ? fallbackPrice : 2499;
    return {
      base,
      weekend: Math.round(base * 1.15),
      peak: Math.round(base * 1.35),
      extraAdult: 800,
      extraBed: 1000,
    };
  };

  const calculateStayTotal = (
    slug: string,
    checkIn: string,
    checkOut: string,
    adults = 2,
    children = 0,
    fallbackPrice?: number | null
  ) => {
    const rules = getRoomRules(slug, fallbackPrice);
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = end.getTime() - start.getTime();
    const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

    const nightlyPrice = rules.base;
    const baseAmount = Math.round(nightlyPrice * nights * 100) / 100;
    const taxRate = 0.12; // 12% statutory GST (CGST 6% + SGST 6%)
    const taxAmount = Math.round(baseAmount * taxRate * 100) / 100;
    const totalAmount = Math.round((baseAmount + taxAmount) * 100) / 100;

    return {
      nights,
      nightlyPrice,
      baseAmount,
      taxAmount,
      taxRate,
      extraGuestAmount: 0,
      totalAmount,
    };
  };

  return (
    <RoomPricingContext.Provider
      value={{
        prices,
        loading,
        getRoomPrice: getRoomPriceFromState,
        getRoomRules,
        calculateStayTotal,
      }}
    >
      {children}
    </RoomPricingContext.Provider>
  );
}

export function useRoomPricing() {
  return useContext(RoomPricingContext);
}
