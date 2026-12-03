"use client";

import { motion } from "framer-motion";
import { Sparkles, RotateCcw } from "lucide-react";
import ProductCard from "./ProductCard";

const silkEase = [0.22, 1, 0.36, 1];

export default function ProductGrid({
  products = [],
  layoutMode = "grid",
  emptyMessage = "No creations found.",
  onClearFilters = null,
}) {
  if (products.length === 0) {
    return (
      <div className="silk-card-surface py-14 text-center rounded-[21px] border border-stone-200/90 p-8 shadow-xs space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center mx-auto">
          <Sparkles className="w-5 h-5" />
        </div>
        <p className="text-sm font-semibold text-stone-800">{emptyMessage}</p>
        <p className="text-xs text-stone-500">
          Try adjusting your search or category filters to explore more 3D creations.
        </p>
        {onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>
    );
  }

  // Fibonacci Concept Layout:
  // Top Row uses Golden Ratio (7:5 ≈ 61.8%:38.2%) with a Spotlight Horizontal Card + Companion Card,
  // followed by high-visibility 4-column gallery rows with Fibonacci spacing (gap-5 = 20px ~ 21px).
  if (layoutMode === "fibonacci" && products.length >= 2) {
    const [leadProduct, companionProduct, ...restProducts] = products;

    return (
      <div className="space-y-5 sm:space-y-6">
        {/* Golden Ratio Lead Pair (61.8% : 38.2% visual hierarchy) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <motion.div
            key={leadProduct.id || leadProduct._id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: silkEase }}
            className="lg:col-span-7"
          >
            <ProductCard product={leadProduct} variant="spotlight" />
          </motion.div>

          <motion.div
            key={companionProduct.id || companionProduct._id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: silkEase }}
            className="lg:col-span-5"
          >
            <ProductCard product={companionProduct} variant="companion" />
          </motion.div>
        </div>

        {/* High-Visibility 4-Column Gallery Grid for Remaining Products */}
        {restProducts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {restProducts.map((product, idx) => (
              <motion.div
                key={product.id || product._id || idx}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: Math.min(idx * 0.04, 0.32),
                  ease: silkEase,
                }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {products.map((product, idx) => (
        <motion.div
          key={product.id || product._id || idx}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.45,
            delay: Math.min(idx * 0.035, 0.28),
            ease: silkEase,
          }}
        >
          <ProductCard product={product} />
        </motion.div>
      ))}
    </div>
  );
}
