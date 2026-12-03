"use client";

import { useState, useMemo, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  X,
  SlidersHorizontal,
  LayoutGrid,
  Columns2,
  RotateCcw,
} from "lucide-react";
import ProductGrid from "@/components/products/ProductGrid";
import { productsAPI, categoriesAPI } from "@/lib/api";

const FILTER_BUTTON_LABEL = "Search & Filter";

function ShopContent() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category");

  const [selectedCategory, setSelectedCategory] = useState(categoryParam || "all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [layoutMode, setLayoutMode] = useState("fibonacci"); // "fibonacci" | "grid"
  const [isControlsOpen, setIsControlsOpen] = useState(false);

  // Trigger button X-direction typing animation state (matching WhatsApp button)
  const [isBtnExpanded, setIsBtnExpanded] = useState(false);
  const [typedBtnText, setTypedBtnText] = useState("");
  const typingIntervalRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const [productsList, setProductsList] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [loading, setLoading] = useState(true);

  const dockContainerRef = useRef(null);
  const searchInputRef = useRef(null);

  const clearButtonTimers = useCallback(() => {
    if (typingIntervalRef.current) {
      clearInterval(typingIntervalRef.current);
      typingIntervalRef.current = null;
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  }, []);

  const startButtonTyping = useCallback(
    (autoCloseAfter = false) => {
      clearButtonTimers();
      setIsBtnExpanded(true);
      setTypedBtnText("");

      let charIndex = 0;
      typingIntervalRef.current = setInterval(() => {
        charIndex += 1;
        setTypedBtnText(FILTER_BUTTON_LABEL.slice(0, charIndex));

        if (charIndex >= FILTER_BUTTON_LABEL.length) {
          clearInterval(typingIntervalRef.current);
          typingIntervalRef.current = null;

          if (autoCloseAfter) {
            typingTimeoutRef.current = setTimeout(() => {
              setIsBtnExpanded(false);
              setTypedBtnText("");
            }, 1400);
          }
        }
      }, 45);
    },
    [clearButtonTimers]
  );

  // Initial mount: open in X direction, type "Search & Filter", then collapse to icon-only
  useEffect(() => {
    const startTimer = setTimeout(() => {
      startButtonTyping(true);
    }, 650);

    return () => {
      clearTimeout(startTimer);
      clearButtonTimers();
    };
  }, [startButtonTyping, clearButtonTimers]);

  useEffect(() => {
    categoriesAPI
      .getAll()
      .then((res) => {
        if (res && Array.isArray(res.categories)) {
          setCategoriesList(res.categories);
        } else {
          setCategoriesList([]);
        }
      })
      .catch((e) => console.warn("Categories fetch error:", e.message));
  }, []);

  useEffect(() => {
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    }
  }, [categoryParam]);

  useEffect(() => {
    setLoading(true);
    productsAPI
      .getAll({ limit: 100 })
      .then((res) => {
        if (res && Array.isArray(res.products)) {
          setProductsList(res.products);
        } else {
          setProductsList([]);
        }
      })
      .catch((err) => {
        console.warn("Failed to load products from server:", err.message);
        setProductsList([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // Auto-close the sticky bottom search/filter bar when clicking anywhere else or pressing Escape
  useEffect(() => {
    if (!isControlsOpen) return;

    const handleClickOutside = (event) => {
      if (dockContainerRef.current && !dockContainerRef.current.contains(event.target)) {
        setIsControlsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsControlsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isControlsOpen]);

  // Filtering and Sorting logic
  const filteredProducts = useMemo(() => {
    let result = Array.isArray(productsList) ? [...productsList] : [];

    // Robust category filter matching slug, id, and normalized name
    if (selectedCategory && selectedCategory !== "all") {
      const target = selectedCategory.toLowerCase().trim();
      const normalizedTarget = target.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

      result = result.filter((p) => {
        const catId = (p.categoryId || "").toLowerCase().trim();
        const catName = (p.category || "").toLowerCase().trim();
        const catSlug = (p.categorySlug || catId).toLowerCase().trim();
        const normalizedCatId = catId.replace(/[^a-z0-9]+/g, "-");
        const normalizedCatName = catName.replace(/[^a-z0-9]+/g, "-");

        if (catId === target || catName === target || catSlug === target) return true;

        if (
          normalizedCatId === normalizedTarget ||
          normalizedCatName === normalizedTarget ||
          normalizedCatId.includes(normalizedTarget) ||
          normalizedTarget.includes(normalizedCatId)
        ) {
          return true;
        }

        if (target.includes("name") && (catId.includes("name") || catName.includes("name"))) return true;
        if (
          (target.includes("figurin") || target.includes("miniature")) &&
          (catId.includes("figurin") || catName.includes("figurin") || catId.includes("miniature"))
        ) {
          return true;
        }
        if (target.includes("idol") && (catId.includes("idol") || catName.includes("idol"))) return true;
        if (target.includes("decor") && (catId.includes("decor") || catName.includes("decor"))) return true;
        if (target.includes("planter") && (catId.includes("planter") || catName.includes("planter"))) return true;

        return catName.includes(target) || catId.includes(target);
      });
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          String(p.id) === q ||
          p.name?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.shortDescription?.toLowerCase().includes(q) ||
          p.tags?.some((t) => t?.toLowerCase().includes(q))
      );
    }

    // Sorting
    if (sortBy === "price-low") {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === "price-high") {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === "name-asc") {
      result.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    } else if (sortBy === "name-desc") {
      result.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
    } else if (sortBy === "featured") {
      result.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));
    }

    return result;
  }, [productsList, selectedCategory, searchQuery, sortBy]);

  const clearAllFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setSortBy("featured");
  };

  const isFiltered = selectedCategory !== "all" || Boolean(searchQuery.trim());

  const handleToggleDock = () => {
    clearButtonTimers();
    setIsBtnExpanded(false);
    setTypedBtnText("");
    setIsControlsOpen((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => searchInputRef.current?.focus(), 60);
      }
      return next;
    });
  };

  const handleBtnMouseEnter = () => {
    if (!isControlsOpen) {
      startButtonTyping(false);
    }
  };

  const handleBtnMouseLeave = () => {
    clearButtonTimers();
    setIsBtnExpanded(false);
    setTypedBtnText("");
  };

  return (
    <div className="silk-page-canvas relative min-h-screen overflow-hidden">
      {/* Static Fibonacci Golden Spiral Architectural Watermark (No Background Animation) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 890 550"
        fill="none"
        className="pointer-events-none absolute top-0 right-0 w-[680px] max-w-none opacity-[0.045] text-amber-800"
      >
        <rect x="0.5" y="0.5" width="889" height="549" stroke="currentColor" strokeWidth="1" />
        <line x1="550" y1="0" x2="550" y2="550" stroke="currentColor" strokeWidth="1" />
        <line x1="550" y1="340" x2="890" y2="340" stroke="currentColor" strokeWidth="1" />
        <line x1="680" y1="340" x2="680" y2="550" stroke="currentColor" strokeWidth="1" />
        <path
          d="M 550 550 A 550 550 0 0 1 0 0 M 550 0 A 340 340 0 0 1 890 340 M 890 340 A 210 210 0 0 1 680 550 M 680 550 A 130 130 0 0 1 550 420"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>

      {/* Main Content Container - Maximum Product Visibility Directly from Top */}
      <div className="relative z-10 pt-4 sm:pt-6 pb-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 h-72 rounded-[21px] bg-white/80 border border-stone-200/80 animate-pulse" />
              <div className="lg:col-span-5 h-72 rounded-[21px] bg-white/80 border border-stone-200/80 animate-pulse" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-72 rounded-[21px] bg-white/80 border border-stone-200/80 animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : (
          <ProductGrid
            products={filteredProducts}
            layoutMode={layoutMode}
            onClearFilters={isFiltered ? clearAllFilters : null}
          />
        )}
      </div>

      {/* ==================================================================== */}
      {/* STICKY BOTTOM-RIGHT FILTER TRIGGER (ABOVE WHATSAPP) + COMPACT BOTTOM */}
      {/* SEARCH & CATEGORY FILTER STRIP (OPENS AT BOTTOM, NEVER IN CENTER)   */}
      {/* ==================================================================== */}
      <div ref={dockContainerRef}>
        {/* Ultra-Compact Bottom Filter & Search Bar (Hugs bottom edge so screen stays clear for products) */}
        {isControlsOpen && (
          <div className="fixed bottom-3 sm:bottom-4 left-3 right-20 sm:left-4 sm:right-22 lg:left-6 lg:right-24 z-40 max-w-6xl mx-auto rounded-2xl bg-white/95 backdrop-blur-xl border border-stone-200/95 shadow-[0_12px_36px_-10px_rgba(28,25,23,0.24)] px-3 py-2 sm:px-4 sm:py-2.5 space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
            {/* Row 1: Search Input + Sort + Layout + Live Count + Reset */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, category, or ID..."
                  className="w-full pl-8 pr-8 py-1.5 text-xs bg-stone-50 focus:bg-white border border-stone-200 focus:border-amber-600 rounded-xl focus:outline-hidden text-stone-900 placeholder:text-stone-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-stone-400 hover:text-stone-700 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-[11px] font-semibold text-stone-800 focus:outline-hidden focus:border-amber-600 cursor-pointer"
                  aria-label="Sort products"
                >
                  <option value="featured">Featured</option>
                  <option value="price-low">Price: Low–High</option>
                  <option value="price-high">Price: High–Low</option>
                  <option value="name-asc">Name A–Z</option>
                  <option value="name-desc">Name Z–A</option>
                </select>

                <div
                  className="flex items-center p-0.5 rounded-xl bg-stone-100 border border-stone-200/80"
                  role="group"
                  aria-label="Gallery layout"
                >
                  <button
                    type="button"
                    onClick={() => setLayoutMode("fibonacci")}
                    className={`inline-flex items-center justify-center w-7 h-6 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      layoutMode === "fibonacci"
                        ? "bg-white text-amber-800 shadow-2xs"
                        : "text-stone-500 hover:text-stone-800"
                    }`}
                    title="Golden Ratio View (φ)"
                    aria-label="Golden Ratio View"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-3.5 h-3.5 block"
                      aria-hidden="true"
                    >
                      <ellipse cx="12" cy="11.5" rx="6.5" ry="4.5" />
                      <line x1="12" y1="4" x2="12" y2="20" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayoutMode("grid")}
                    className={`inline-flex items-center justify-center w-7 h-6 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      layoutMode === "grid"
                        ? "bg-white text-stone-900 shadow-2xs"
                        : "text-stone-500 hover:text-stone-800"
                    }`}
                    title="Grid View"
                    aria-label="Grid View"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 block" />
                  </button>
                </div>

                <span className="hidden sm:inline-block px-2 py-1 rounded-lg bg-stone-100 text-[10px] font-bold text-stone-600 tabular-nums">
                  {filteredProducts.length}/{productsList.length}
                </span>

                {isFiltered && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-bold transition-colors cursor-pointer"
                    title="Reset Filters"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Slim 1-Line Scrollable Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`px-3 py-1 text-[11px] font-bold rounded-lg whitespace-nowrap transition-all cursor-pointer shrink-0 ${selectedCategory === "all"
                  ? "bg-stone-900 text-white shadow-2xs"
                  : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                  }`}
              >
                All ({productsList.length})
              </button>
              {categoriesList.map((cat) => {
                const slug = cat.slug || cat.id;
                const isSelected = selectedCategory === slug;
                return (
                  <button
                    key={cat.id || slug}
                    type="button"
                    onClick={() => setSelectedCategory(slug)}
                    className={`px-3 py-1 text-[11px] font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer shrink-0 ${isSelected
                      ? "bg-amber-600 text-white shadow-2xs"
                      : "bg-stone-100 text-stone-700 hover:bg-amber-50 hover:text-amber-900"
                      }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Filter Trigger Icon Button Positioned Directly Above Floating WhatsApp */}
        <div className="fixed bottom-20 right-4 sm:right-5 z-40">
          <button
            type="button"
            onClick={handleToggleDock}
            onMouseEnter={handleBtnMouseEnter}
            onMouseLeave={handleBtnMouseLeave}
            className={`relative flex items-center justify-center rounded-full shadow-[0_10px_28px_rgba(28,25,23,0.28)] transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 h-12 cursor-pointer border ${isControlsOpen
              ? "w-12 px-0 gap-0 bg-amber-600 hover:bg-amber-700 text-white border-amber-500"
              : isBtnExpanded
                ? "px-4 gap-2 bg-stone-900 text-white border-amber-500/40"
                : "w-12 px-0 gap-0 bg-stone-900 hover:bg-stone-800 text-white border-amber-500/40"
              }`}
            aria-expanded={isControlsOpen}
            aria-label={isControlsOpen ? "Close Search & Filter Bar" : "Open Search & Filter Bar"}
            title={isControlsOpen ? "Close Filters" : "Search & Filter"}
          >
            <div className="relative shrink-0 flex items-center justify-center">
              {isControlsOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <SlidersHorizontal className="w-5 h-5 text-amber-400" />
              )}
              {!isControlsOpen && isFiltered && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 border border-stone-900 rounded-full" />
              )}
            </div>

            {!isControlsOpen && (
              <span
                className={`overflow-hidden whitespace-nowrap text-xs font-bold tracking-wide transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center ${isBtnExpanded ? "max-w-[160px] opacity-100" : "max-w-0 opacity-0"
                  }`}
              >
                <span>{typedBtnText}</span>
                {isBtnExpanded && typedBtnText.length < FILTER_BUTTON_LABEL.length && (
                  <span className="inline-block w-0.5 h-3.5 bg-amber-400 ml-0.5 animate-pulse" />
                )}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="silk-page-canvas min-h-screen py-24 text-center">
          <div className="w-8 h-8 border-2 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
