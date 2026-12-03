"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle, ShoppingBag, ArrowRight, Zap, Star, Sparkles, Clock, Layers } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { createProductWhatsAppUrl } from "@/lib/whatsapp";
import { resolveProductImage, handleImageError } from "@/lib/imageUtils";

export default function ProductCard({ product, variant = "default" }) {
  const router = useRouter();
  const { addToCart } = useCart();

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1, {
      Option: product.isCustomizable ? "Standard Custom" : "Standard",
    });
  };

  const handleQuickBuyNow = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1, {
      Option: product.isCustomizable ? "Standard Custom" : "Standard",
    });
    router.push("/cart");
  };

  const handleWhatsAppQuickInquiry = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const productUrl = `https://www.prime3dworld.in/products/${product.slug || product.id}`;
    const url = createProductWhatsAppUrl({
      productName: product.name,
      productUrl,
      quantity: 1,
      customizationDetails: {
        ProductID: `#${product.id}`,
        Price: `₹${product.price}`,
      },
      hasPhotoUpload: product.customizationType === "figurine",
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const isSpotlight = variant === "spotlight";
  const isCompanion = variant === "companion";
  const isHorizontalFeature = isSpotlight || isCompanion;

  const subtitleText =
    product.shortDescription ||
    `Handcrafted custom ${product.category || "3D print"} crafted with precision finish.`;
  const detailsSnippet =
    product.description && product.description !== product.shortDescription
      ? product.description
      : `${product.material || "Premium UV Resin / PLA+"} • ${product.dimensions || "12–20 cm scale"} • Custom built to order with 3D preview before dispatch.`;

  return (
    <div
      className={`silk-card-surface group relative flex rounded-[21px] border border-stone-200/90 shadow-2xs overflow-hidden h-full ${
        isHorizontalFeature ? "flex-col sm:flex-row" : "flex-col"
      }`}
    >
      {/* Image Container: Full clean display with zero wasted margins */}
      <Link
        href={`/products/${product.slug}`}
        className={`relative flex items-center justify-center overflow-hidden bg-stone-50/50 shrink-0 ${
          isSpotlight
            ? "w-full sm:w-[56%] sm:border-r border-stone-100"
            : isCompanion
              ? "w-full sm:w-[46%] sm:border-r border-stone-100"
              : "w-full min-h-[180px] sm:min-h-[210px] bg-white"
        }`}
      >
        <img
          src={resolveProductImage(product.image_url || product.images?.[0])}
          alt={`${product.name} - Custom 3D print in India`}
          onError={(e) => handleImageError(e)}
          className={`w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 ${
            isSpotlight
              ? "h-full min-h-[240px] max-h-[380px] object-contain"
              : isCompanion
                ? "h-full min-h-[220px] max-h-[360px] object-contain"
                : "h-auto max-h-[240px] sm:max-h-[280px] object-contain rounded-xl"
          }`}
        />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none z-10">
          {isSpotlight ? (
            <span className="inline-flex items-center gap-1 bg-stone-900/90 backdrop-blur-xs text-amber-300 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              <span>Golden Pick • #{product.id}</span>
            </span>
          ) : isCompanion ? (
            <span className="inline-flex items-center gap-1 bg-amber-600/95 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              <span>Featured • #{product.id}</span>
            </span>
          ) : (
            <span className="bg-stone-900/85 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-xs">
              #{product.id}
            </span>
          )}

          {discountPercent > 0 && (
            <span className="bg-amber-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-xs">
              {discountPercent}% OFF
            </span>
          )}
        </div>
      </Link>

      {/* Product Content Details */}
      <div
        className={`flex-1 flex flex-col justify-between ${
          isSpotlight
            ? "p-4 sm:p-5 sm:w-[44%] space-y-3"
            : isCompanion
              ? "p-4 sm:w-[54%] space-y-2.5"
              : "p-3.5 sm:p-4 space-y-2.5"
        }`}
      >
        <div className="space-y-1.5">
          {/* Category & Rating */}
          <div className="flex items-center justify-between text-[11px] text-stone-500">
            <span className="uppercase tracking-wider font-semibold text-amber-700 truncate">
              {product.category}
            </span>
            <div className="flex items-center gap-1 text-stone-700 font-bold shrink-0">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              <span>{product.rating || "4.9"}</span>
            </div>
          </div>

          {/* Product Title */}
          <h3
            className={`font-bold text-stone-900 group-hover:text-amber-700 transition-colors ${
              isSpotlight
                ? "text-base sm:text-lg font-serif line-clamp-2 leading-snug"
                : isCompanion
                  ? "text-sm sm:text-base font-serif line-clamp-2 leading-snug"
                  : "text-sm sm:text-base line-clamp-1"
            }`}
          >
            <Link href={`/products/${product.slug}`}>{product.name}</Link>
          </h3>

          {/* Subtitle directly below Title */}
          {isHorizontalFeature ? (
            <>
              <p className="text-xs font-medium text-amber-900/85 line-clamp-2 leading-relaxed">
                {subtitleText}
              </p>

              {/* Show Details Text + Spec Chips + Full Details Link */}
              <div className="pt-1.5 space-y-1.5">
                <div className="p-2.5 rounded-xl bg-stone-50/90 border border-stone-200/70 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                      Product Details
                    </span>
                    <Link
                      href={`/products/${product.slug}`}
                      className="text-[11px] font-bold text-amber-700 hover:text-amber-800 inline-flex items-center gap-0.5 group/link"
                    >
                      <span className="group-hover/link:underline">Show Details</span>
                      <ArrowRight className="w-3 h-3 transition-transform group-hover/link:translate-x-0.5" />
                    </Link>
                  </div>
                  <p className="text-[11px] text-stone-600 leading-relaxed line-clamp-2">
                    {detailsSnippet}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {product.material && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-stone-200 text-[10px] font-medium text-stone-700 truncate max-w-[140px]">
                        <Layers className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                        <span className="truncate">{product.material}</span>
                      </span>
                    )}
                    {product.print_time && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-stone-200 text-[10px] font-medium text-stone-700">
                        <Clock className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                        <span>{product.print_time}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Compact Default Card Subtitle & Details Link */
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed flex-1">
                {subtitleText}
              </p>
              <Link
                href={`/products/${product.slug}`}
                className="shrink-0 text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-0.5 pt-0.5 whitespace-nowrap transition-colors group/link"
                title="View Product Details"
              >
                <span className="group-hover/link:underline">Details</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-0.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Pricing & Order Actions */}
        <div className="pt-2.5 border-t border-stone-100 space-y-2">
          {/* Price Row */}
          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span
                className={`${
                  isSpotlight ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
                } font-black text-stone-900 tabular-nums`}
              >
                ₹{product.price}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-stone-400 line-through tabular-nums">
                  ₹{product.originalPrice}
                </span>
              )}
            </div>

            {discountPercent > 0 && (
              <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80">
                Save {discountPercent}%
              </span>
            )}
          </div>

          {/* 3 Action Buttons in 2:2:1 Ratio (Add to Cart : Buy Now : WhatsApp Icon) */}
          <div className="grid grid-cols-5 gap-1.5 items-center">
            {/* Add to Cart Button (Ratio 2 - col-span-2) */}
            <button
              type="button"
              onClick={handleQuickAdd}
              className="col-span-2 flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] sm:text-xs font-semibold transition-colors active:scale-95 cursor-pointer"
              title="Add to Cart"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-stone-600 shrink-0" />
              <span className="truncate">Add to Cart</span>
            </button>

            {/* Buy Now Button (Ratio 2 - col-span-2) */}
            <button
              type="button"
              onClick={handleQuickBuyNow}
              className="col-span-2 flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-[11px] sm:text-xs font-bold shadow-xs transition-colors active:scale-95 cursor-pointer"
              title="Buy Now (Instant Checkout)"
            >
              <Zap className="w-3.5 h-3.5 fill-current text-stone-950 shrink-0" />
              <span className="truncate">Buy Now</span>
            </button>

            {/* WhatsApp Button - Icon Only (Ratio 1 - col-span-1) */}
            <button
              type="button"
              onClick={handleWhatsAppQuickInquiry}
              className="col-span-1 flex items-center justify-center py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors active:scale-95 cursor-pointer"
              title="Order / Inquire on WhatsApp"
            >
              <MessageCircle className="w-4 h-4 fill-current" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
