"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Layers,
  Plus,
  ArrowUp,
  ArrowDown,
  Edit2,
  Trash2,
  ExternalLink,
  Save,
  X,
  Check,
  Sparkles,
  Search,
  Loader2,
  AlertCircle,
  FolderPlus,
  Palette,
  Eye,
  RefreshCw,
  Hash,
  ShoppingBag,
  Upload,
  Image as ImageIcon,
  BarChart3,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { categoriesAPI } from "@/lib/api";
import { resolveProductImage, handleImageError } from "@/lib/imageUtils";

const COLOR_PRESETS = [
  "#D97706", // Amber
  "#EA580C", // Orange
  "#DC2626", // Red
  "#7C3AED", // Violet
  "#2563EB", // Blue
  "#059669", // Emerald
  "#0D9488", // Teal
  "#1C1917", // Black/Dark
];

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const searchInputRef = useRef(null);

  // Create / Edit Drawer or Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null); // null = create mode
  const [submitting, setSubmitting] = useState(false);
  const [categoryImageFile, setCategoryImageFile] = useState(null);
  const [categoryImagePreview, setCategoryImagePreview] = useState("");
  const categoryFileInputRef = useRef(null);

  // Form State
  const initialFormState = {
    name: "",
    slug: "",
    tagline: "",
    shortDescription: "",
    description: "",
    accentColor: "#D97706",
    image_url: "",
    order: 1,
    status: "active",
  };
  const [formData, setFormData] = useState(initialFormState);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 4500);
  };

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await categoriesAPI.getAllAdmin();
      if (res && res.categories) {
        setCategories(res.categories);
      } else {
        // Fallback to public categories
        const pub = await categoriesAPI.getAll();
        setCategories(pub?.categories || []);
      }
    } catch (err) {
      console.warn("Failed to load admin categories:", err.message);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  // Open Create Form
  const handleOpenCreate = () => {
    setEditingCategory(null);
    setCategoryImageFile(null);
    setCategoryImagePreview("");
    setFormError("");
    setFormData({
      ...initialFormState,
      order: (categories.length > 0 ? Math.max(...categories.map((c) => c.order || 0)) : 0) + 1,
    });
    setIsFormOpen(true);
  };

  // Open Edit Form
  const handleOpenEdit = (cat) => {
    setEditingCategory(cat);
    setCategoryImageFile(null);
    setCategoryImagePreview(cat.image_url || "");
    setFormError("");
    setFormData({
      name: cat.name || "",
      slug: cat.slug || "",
      tagline: cat.tagline || "",
      shortDescription: cat.shortDescription || "",
      description: cat.description || "",
      accentColor: cat.accentColor || "#D97706",
      image_url: cat.image_url || "",
      order: cat.order !== undefined ? cat.order : 1,
      status: cat.status || "active",
    });
    setIsFormOpen(true);
  };

  const handleCategoryFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith("image/")) {
        alert("Please select a valid image file (JPG, PNG, WebP).");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        alert("File size exceeds 10MB limit.");
        return;
      }
      setCategoryImageFile(file);
      setCategoryImagePreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveImage = () => {
    setCategoryImageFile(null);
    setCategoryImagePreview("");
    setFormData((prev) => ({
      ...prev,
      image_url: "",
    }));
    if (categoryFileInputRef.current) {
      categoryFileInputRef.current.value = "";
    }
  };

  // Submit Form (Create or Update)
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setSubmitting(true);
    setFormError("");

    try {
      const dataToSend = new FormData();
      dataToSend.append("name", formData.name.trim());
      dataToSend.append("slug", formData.slug.trim());
      if (formData.tagline) dataToSend.append("tagline", formData.tagline.trim());
      if (formData.shortDescription) dataToSend.append("shortDescription", formData.shortDescription.trim());
      if (formData.description) dataToSend.append("description", formData.description.trim());
      if (formData.accentColor) dataToSend.append("accentColor", formData.accentColor.trim());
      dataToSend.append("order", formData.order);
      dataToSend.append("status", formData.status || "active");

      if (categoryImageFile) {
        dataToSend.append("image", categoryImageFile);
      } else if (formData.image_url && formData.image_url.trim()) {
        dataToSend.append("image_url", formData.image_url.trim());
      } else if (editingCategory && !formData.image_url) {
        dataToSend.append("image_url", "");
        dataToSend.append("removeImage", "true");
      }

      if (editingCategory) {
        // Update existing category
        const res = await categoriesAPI.update(editingCategory._id, dataToSend);
        showToast(`Category "${res.category?.name || formData.name}" updated successfully!`);
      } else {
        // Create new category
        const res = await categoriesAPI.create(dataToSend);
        showToast(`Category "${res.category?.name || formData.name}" created with priority #${formData.order}!`);
      }
      setIsFormOpen(false);
      await loadCategories();
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || "Failed to save category";
      setFormError(errorMsg);
      showToast("Error: " + errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  // 1-Click Priority Update
  const handleUpdatePriority = async (catId, newOrder) => {
    if (!catId) return;
    const parsed = Number(newOrder);
    if (isNaN(parsed) || parsed < 1) return;

    try {
      await categoriesAPI.update(catId, { order: parsed });
      showToast(`Priority shifted to #${parsed}! Re-sorted live across storefront.`);
      await loadCategories();
    } catch (err) {
      alert("Failed to update priority: " + err.message);
    }
  };

  // Swap / Move Up (Increase Priority)
  const handleMoveUp = async (cat, index) => {
    if (index === 0) return; // already top
    const currentOrder = cat.order !== undefined ? cat.order : index + 1;
    const targetOrder = Math.max(1, currentOrder - 1);
    await handleUpdatePriority(cat._id, targetOrder);
  };

  // Move Down (Decrease Priority)
  const handleMoveDown = async (cat, index) => {
    const currentOrder = cat.order !== undefined ? cat.order : index + 1;
    const targetOrder = currentOrder + 1;
    await handleUpdatePriority(cat._id, targetOrder);
  };

  // Delete Category
  const handleDeleteCategory = async (cat) => {
    if (!confirm(`Are you sure you want to permanently delete category "${cat.name}"? Products assigned to it may need re-categorization.`)) {
      return;
    }
    try {
      await categoriesAPI.delete(cat._id);
      showToast(`Category "${cat.name}" deleted successfully.`);
      await loadCategories();
    } catch (err) {
      alert("Failed to delete category: " + err.message);
    }
  };

  // Filtered Categories & Live Analytics Metrics
  const activeCount = categories.filter((c) => c.status !== "inactive").length;
  const inactiveCount = categories.length - activeCount;
  const activePercent = categories.length > 0 ? Math.round((activeCount / categories.length) * 100) : 0;
  const totalMappedProducts = categories.reduce((sum, c) => sum + (Number(c.productCount) || 0), 0);

  const filteredCategories = categories.filter((cat) => {
    if (statusFilter === "active" && cat.status === "inactive") return false;
    if (statusFilter === "inactive" && cat.status !== "inactive") return false;
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      cat.name?.toLowerCase().includes(q) ||
      cat.slug?.toLowerCase().includes(q) ||
      cat.tagline?.toLowerCase().includes(q) ||
      cat.shortDescription?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-stone-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-stone-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header: Single-Row Clean Title + Hover-Expand Icon Actions */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 truncate">
          Categories &amp; Storefront Priority
        </h1>

        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
          {/* Analytics Toggle Button */}
          <button
            type="button"
            onClick={() => setIsAnalyticsOpen((prev) => !prev)}
            className={`group inline-flex items-center justify-center p-2.5 hover:px-3.5 rounded-xl border text-xs font-semibold transition-all duration-300 shadow-2xs cursor-pointer ${
              isAnalyticsOpen
                ? "bg-amber-50 border-amber-400 text-amber-800 hover:bg-amber-100"
                : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
            }`}
            title={isAnalyticsOpen ? "Hide Category Analytics" : "View Category Analytics"}
            aria-label="Toggle Category Analytics"
            aria-expanded={isAnalyticsOpen}
          >
            <BarChart3 className={`w-4 h-4 shrink-0 ${isAnalyticsOpen ? "text-amber-700" : "text-stone-600"}`} />
            <span className="max-w-0 overflow-hidden opacity-0 group-hover:max-w-[120px] group-hover:opacity-100 group-hover:ml-1.5 transition-all duration-300 whitespace-nowrap">
              Analytics
            </span>
          </button>

          {/* Search & Filter Toggle Icon Button */}
          <button
            type="button"
            onClick={() => {
              setIsSearchOpen((prev) => {
                const next = !prev;
                if (next) {
                  setTimeout(() => searchInputRef.current?.focus(), 50);
                }
                return next;
              });
            }}
            className={`group relative inline-flex items-center justify-center p-2.5 hover:px-3.5 rounded-xl border text-xs font-semibold transition-all duration-300 shadow-2xs cursor-pointer ${
              isSearchOpen || searchTerm || statusFilter !== "all"
                ? "bg-amber-50 border-amber-400 text-amber-800 hover:bg-amber-100"
                : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
            }`}
            title={isSearchOpen ? "Hide Search & Filters" : "Search Categories"}
            aria-label="Toggle Search and Filters"
            aria-expanded={isSearchOpen}
          >
            {isSearchOpen ? <X className="w-4 h-4 shrink-0" /> : <Search className="w-4 h-4 shrink-0" />}
            <span className="max-w-0 overflow-hidden opacity-0 group-hover:max-w-[120px] group-hover:opacity-100 group-hover:ml-1.5 transition-all duration-300 whitespace-nowrap">
              {isSearchOpen ? "Close" : "Search"}
            </span>
            {!isSearchOpen && (searchTerm || statusFilter !== "all") && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-600 ring-2 ring-white" />
            )}
          </button>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={loadCategories}
            className="group inline-flex items-center justify-center p-2.5 hover:px-3.5 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-all duration-300 shadow-2xs cursor-pointer"
            title="Refresh Categories"
            aria-label="Refresh Categories"
          >
            <RefreshCw className={`w-4 h-4 shrink-0 ${loading ? "animate-spin text-amber-600" : ""}`} />
            <span className="max-w-0 overflow-hidden opacity-0 group-hover:max-w-[120px] group-hover:opacity-100 group-hover:ml-1.5 transition-all duration-300 whitespace-nowrap">
              Refresh
            </span>
          </button>

          {/* View Storefront Shop Link */}
          <Link
            href="/shop"
            target="_blank"
            className="group inline-flex items-center justify-center p-2.5 hover:px-3.5 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-stone-800 font-semibold text-xs transition-all duration-300 shadow-2xs"
            title="View Storefront Shop"
            aria-label="View Storefront Shop"
          >
            <ExternalLink className="w-4 h-4 shrink-0 text-stone-600 group-hover:text-amber-700" />
            <span className="max-w-0 overflow-hidden opacity-0 group-hover:max-w-[160px] group-hover:opacity-100 group-hover:ml-1.5 transition-all duration-300 whitespace-nowrap">
              View Shop
            </span>
          </Link>

          {/* Add New Category Button */}
          <button
            type="button"
            onClick={handleOpenCreate}
            className="group inline-flex items-center justify-center p-2.5 hover:px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-all duration-300 shadow-sm active:scale-95 cursor-pointer"
            title="Add New Category"
            aria-label="Add New Category"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="max-w-0 overflow-hidden opacity-0 group-hover:max-w-[160px] group-hover:opacity-100 group-hover:ml-1.5 transition-all duration-300 whitespace-nowrap">
              Add Category
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible Enhanced Analytics Strip (Hidden by default until Analytics icon clicked) */}
      {isAnalyticsOpen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Card 1: Total Categories */}
          <div className="relative overflow-hidden bg-white p-4 rounded-2xl border border-stone-200/90 shadow-2xs flex items-start justify-between gap-3 group hover:border-stone-300 transition-colors">
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
                Total Categories
              </span>
              <span className="text-2xl font-bold font-serif text-stone-900 block tabular-nums">
                {categories.length}
              </span>
              <span className="text-[11px] text-stone-500 block">
                {activeCount} active • {inactiveCount} hidden
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
          </div>

          {/* Card 2: Storefront Visibility */}
          <div className="relative overflow-hidden bg-gradient-to-br from-white to-emerald-50/50 p-4 rounded-2xl border border-emerald-200/70 shadow-2xs flex flex-col justify-between gap-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-emerald-800/80 uppercase tracking-wider block">
                  Active on Storefront
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-serif text-emerald-700 tabular-nums">
                    {activeCount}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-md">
                    {activePercent}% live
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="w-full h-1.5 bg-emerald-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                style={{ width: `${activePercent}%` }}
              />
            </div>
          </div>

          {/* Card 3: Top #1 Priority Group */}
          <div className="relative overflow-hidden bg-gradient-to-br from-white to-amber-50/70 p-4 rounded-2xl border border-amber-200/80 shadow-2xs flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
                Top #1 Priority Group
              </span>
              <span className="text-sm font-bold text-stone-900 truncate block" title={categories[0]?.name}>
                {categories[0]?.name || "No categories yet"}
              </span>
              <div className="flex items-center gap-1.5 text-[11px] text-amber-900/80 font-medium">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white shadow-2xs"
                  style={{ backgroundColor: categories[0]?.accentColor || "#D97706" }}
                />
                <span>{categories[0]?.itemCount || `${categories[0]?.productCount || 0} Products`}</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>

          {/* Card 4: Linked Products & Quick Action */}
          <div className="relative overflow-hidden bg-white p-4 rounded-2xl border border-stone-200/90 shadow-2xs flex items-start justify-between gap-3 hover:border-amber-300 transition-colors">
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
                Catalog Distribution
              </span>
              <span className="text-2xl font-bold font-serif text-stone-900 block tabular-nums">
                {totalMappedProducts > 0 ? totalMappedProducts : categories.length}
                <span className="text-xs font-sans font-medium text-stone-500 ml-1">
                  {totalMappedProducts > 0 ? "products" : "groups"}
                </span>
              </span>
              <Link
                href="/admin/products"
                className="text-xs font-bold text-amber-700 hover:text-amber-800 inline-flex items-center gap-1 group"
              >
                <span>Manage Products</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200/60">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Search and Filters (Hidden by default until Search icon clicked) */}
      {isSearchOpen && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-stone-200/90 shadow-2xs animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search categories by name, slug, or keywords..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-hidden focus:border-amber-600 text-stone-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-medium text-stone-700 focus:bg-white focus:outline-hidden focus:border-amber-600 cursor-pointer"
            >
              <option value="all">All Status ({categories.length})</option>
              <option value="active">Active ({activeCount})</option>
              <option value="inactive">Hidden ({inactiveCount})</option>
            </select>

            {(searchTerm || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
                className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs font-medium transition-colors cursor-pointer"
              >
                Reset
              </button>
            )}

            <span className="text-[11px] text-stone-500 px-1">
              <strong>{filteredCategories.length}</strong> shown
            </span>
          </div>
        </div>
      )}

      {/* Categories Priority Table & Cards */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-600" />
            <h2 className="font-bold text-sm text-stone-900">
              Active Category Hierarchy & Display Order
            </h2>
          </div>
          <span className="text-[11px] text-stone-500">
            Lower priority number (#1, #2) appears first on customer navigation
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-amber-600 animate-spin mx-auto" />
            <p className="text-xs text-stone-500">Loading categories and live order...</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-stone-800">
              {searchTerm
                ? `No categories found matching "${searchTerm}"`
                : "No categories match the selected filter"}
            </p>
            <p className="text-xs text-stone-500">Try adjusting your search query or filter.</p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {filteredCategories.map((cat, idx) => {
              const priorityNum = cat.order !== undefined ? cat.order : idx + 1;
              const isFirst = idx === 0;
              const isLast = idx === filteredCategories.length - 1;

              return (
                <div
                  key={cat._id || cat.slug || idx}
                  className="p-4 sm:p-5 hover:bg-stone-50/70 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  {/* Left: Priority Ranker + Color Dot + Details */}
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                    {/* Priority Control Box */}
                    <div className="flex items-center bg-stone-100 border border-stone-300 rounded-xl p-1 shadow-2xs shrink-0">
                      <button
                        type="button"
                        disabled={isFirst}
                        onClick={() => handleMoveUp(cat, idx)}
                        className="p-1.5 hover:bg-white rounded-lg text-stone-600 hover:text-amber-700 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer transition-colors"
                        title="Move Up (Increase Priority - Appear Earlier)"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex items-center px-1.5" title="Category Display Priority">
                        <span className="text-[10px] font-bold text-amber-700 mr-0.5">#</span>
                        <input
                          type="number"
                          min="1"
                          value={priorityNum}
                          onChange={(e) => handleUpdatePriority(cat._id, e.target.value)}
                          className="w-7 text-center text-xs font-black text-amber-950 bg-transparent focus:outline-hidden"
                          title="Directly edit priority number"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={isLast}
                        onClick={() => handleMoveDown(cat, idx)}
                        className="p-1.5 hover:bg-white rounded-lg text-stone-600 hover:text-amber-700 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer transition-colors"
                        title="Move Down (Decrease Priority - Appear Later)"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Color Swatch */}
                    <div
                      className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs ring-2 ring-white"
                      style={{ backgroundColor: cat.accentColor || "#D97706" }}
                      title={`Accent Color: ${cat.accentColor || "#D97706"}`}
                    />

                    {/* Category Cover Photo Thumbnail */}
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0 shadow-2xs group">
                      <img
                        src={resolveProductImage(cat.image_url)}
                        alt={cat.name}
                        onError={(e) => handleImageError(e)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>

                    {/* Category Title & Info */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-sm text-stone-900">{cat.name}</h3>
                        <span className="font-mono text-[10px] text-stone-500 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                          {cat.slug || cat.id}
                        </span>
                        {cat.status === "inactive" && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-200 text-stone-700">
                            Inactive
                          </span>
                        )}
                      </div>

                      {cat.tagline && (
                        <p className="text-xs text-amber-800 font-medium mt-0.5">
                          {cat.tagline}
                        </p>
                      )}

                      {cat.shortDescription && (
                        <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5 max-w-xl">
                          {cat.shortDescription}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Item Count + Operations */}
                  <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                    <span className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-stone-100 text-stone-800 border border-stone-200">
                      {cat.itemCount || `${cat.productCount || 0} Products`}
                    </span>

                    {/* View in Shop */}
                    <Link
                      href={`/shop?category=${cat.slug || cat.id}`}
                      target="_blank"
                      className="p-2 rounded-xl text-stone-400 hover:text-stone-800 hover:bg-stone-100 transition-colors"
                      title="View live category catalog in new tab"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>

                    {/* Edit Button */}
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(cat)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold transition-colors cursor-pointer"
                      title="Edit Category Details & Specs"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-amber-700" />
                      <span>Edit</span>
                    </button>

                    {/* Delete Button */}
                    {cat._id && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete this category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* FULL-SCREEN / SPACIOUS CREATE & EDIT CATEGORY MODAL */}
      {/* ======================================================== */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4 md:p-6 overflow-hidden">
          <div className="bg-white w-full h-full sm:h-auto sm:max-h-[94vh] sm:max-w-4xl lg:max-w-5xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Sticky Header */}
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50/70 shrink-0">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-xs"
                  style={{ backgroundColor: formData.accentColor || "#D97706" }}
                >
                  {editingCategory ? <Edit2 className="w-5 h-5" /> : <FolderPlus className="w-5 h-5" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900 truncate">
                      {editingCategory ? `Edit Category: ${editingCategory.name}` : "Create New Storefront Category"}
                    </h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${formData.status === "active"
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-stone-200 text-stone-700 border border-stone-300"
                        }`}
                    >
                      {formData.status === "active" ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500">
                    Configure title, ordering priority, uncropped banner image, and storefront styling.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-2 rounded-full text-stone-400 hover:text-stone-900 hover:bg-stone-200/60 transition-colors cursor-pointer"
                title="Close (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Form */}
            <form onSubmit={handleSubmitForm} className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Form Error Banner if any */}
                {formError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                  {/* Left Column: Form Details (7 Cols) */}
                  <div className="lg:col-span-7 space-y-4 text-xs">
                    {/* Category Name */}
                    <div className="space-y-1">
                      <label className="font-bold text-stone-800 flex items-center justify-between">
                        <span>Category Name *</span>
                        <span className="text-[10px] font-normal text-stone-400">{formData.name.length}/60 chars</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 3D Architectural Scale Models"
                        value={formData.name}
                        onChange={(e) => {
                          const newName = e.target.value;
                          setFormData({
                            ...formData,
                            name: newName,
                            // Auto-generate slug if create mode
                            slug: editingCategory
                              ? formData.slug
                              : newName
                                .toLowerCase()
                                .replace(/[^\w\s-]/g, "")
                                .replace(/[\s_-]+/g, "-"),
                          });
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-stone-900 text-sm font-medium focus:bg-white focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 transition-all"
                      />
                    </div>

                    {/* Display Priority & URL Slug in 2 Columns */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <label className="font-bold text-stone-800 flex items-center gap-1">
                          <Hash className="w-3.5 h-3.5 text-amber-600" />
                          <span>Display Priority *</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={formData.order}
                          onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) || 1 })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-stone-900 font-bold focus:bg-white focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
                        />
                        <span className="text-[10px] text-stone-400 block">Priority #1 displays first on storefront</span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="font-bold text-stone-800">URL Slug *</label>
                          <button
                            type="button"
                            onClick={() => {
                              const auto = formData.name
                                .toLowerCase()
                                .replace(/[^\w\s-]/g, "")
                                .replace(/[\s_-]+/g, "-");
                              setFormData({ ...formData, slug: auto });
                            }}
                            className="text-[10px] font-semibold text-amber-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                            title="Auto-generate slug from name"
                          >
                            <RefreshCw className="w-2.5 h-2.5" />
                            <span>Sync from Name</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="e.g. architectural-models"
                          value={formData.slug}
                          onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 font-mono text-stone-900 focus:bg-white focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
                        />
                        <span className="text-[10px] text-stone-400 block font-mono">/shop?category={formData.slug || "slug"}</span>
                      </div>
                    </div>

                    {/* Tagline / Catchphrase */}
                    <div className="space-y-1">
                      <label className="font-bold text-stone-800">Tagline / Catchphrase</label>
                      <input
                        type="text"
                        placeholder="e.g. Precision structural prototypes & realistic miniature models"
                        value={formData.tagline}
                        onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-stone-900 focus:bg-white focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
                      />
                    </div>

                    {/* Short Description */}
                    <div className="space-y-1">
                      <label className="font-bold text-stone-800">Short Description</label>
                      <textarea
                        rows={3}
                        placeholder="e.g. Fine detail structural scale models for builders, architects and collectors. Crafted layer by layer with durable photopolymer materials."
                        value={formData.shortDescription}
                        onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-stone-900 focus:bg-white focus:outline-hidden focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 resize-none leading-relaxed"
                      />
                    </div>

                    {/* Visibility Status */}
                    <div className="space-y-1.5 pt-2">
                      <label className="font-bold text-stone-800 block">Visibility Status on Storefront</label>
                      <div className="grid grid-cols-2 gap-3">
                        <label
                          className={`p-3 rounded-2xl border-2 flex items-center gap-2.5 cursor-pointer transition-all ${formData.status === "active"
                            ? "bg-amber-50/60 border-amber-500 shadow-2xs"
                            : "bg-stone-50 border-stone-200 hover:border-stone-300"
                            }`}
                        >
                          <input
                            type="radio"
                            name="status"
                            value="active"
                            checked={formData.status === "active"}
                            onChange={() => setFormData({ ...formData, status: "active" })}
                            className="text-amber-600 focus:ring-amber-500 w-4 h-4"
                          />
                          <div>
                            <span className="font-bold text-stone-900 block text-xs">Active (Published)</span>
                            <span className="text-[10px] text-stone-500">Visible on storefront catalog</span>
                          </div>
                        </label>

                        <label
                          className={`p-3 rounded-2xl border-2 flex items-center gap-2.5 cursor-pointer transition-all ${formData.status === "inactive"
                            ? "bg-stone-200/60 border-stone-500 shadow-2xs"
                            : "bg-stone-50 border-stone-200 hover:border-stone-300"
                            }`}
                        >
                          <input
                            type="radio"
                            name="status"
                            value="inactive"
                            checked={formData.status === "inactive"}
                            onChange={() => setFormData({ ...formData, status: "inactive" })}
                            className="text-stone-600 focus:ring-stone-500 w-4 h-4"
                          />
                          <div>
                            <span className="font-bold text-stone-900 block text-xs">Inactive (Hidden)</span>
                            <span className="text-[10px] text-stone-500">Draft mode / hidden from users</span>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Accent Color Palette */}
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-stone-800 flex items-center gap-1.5">
                          <Palette className="w-3.5 h-3.5 text-amber-600" />
                          <span>Category Accent Color</span>
                        </label>
                        <span className="font-mono text-[11px] font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded-md border border-stone-200">
                          {formData.accentColor}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {COLOR_PRESETS.map((color) => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setFormData({ ...formData, accentColor: color })}
                            className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer shadow-2xs ${formData.accentColor === color ? "border-stone-900 scale-125 shadow-md ring-2 ring-amber-500/30" : "border-white hover:scale-110"
                              }`}
                            style={{ backgroundColor: color }}
                            title={color}
                          />
                        ))}
                        <input
                          type="color"
                          value={formData.accentColor}
                          onChange={(e) => setFormData({ ...formData, accentColor: e.target.value })}
                          className="w-7 h-7 rounded-full border border-stone-200 cursor-pointer p-0 shadow-2xs"
                          title="Pick custom color"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Full Uncut Image Display & Storefront Preview (5 Cols) */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* Header with Cloudinary Badge */}
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-xs text-stone-800 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-amber-600" />
                        <span>Category Cover Image</span>
                      </label>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                        <Sparkles className="w-3 h-3 text-emerald-600" />
                        <span>Full Display (Uncut)</span>
                      </span>
                    </div>

                    {/* Hidden Native File Input */}
                    <input
                      ref={categoryFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleCategoryFileChange}
                      className="hidden"
                    />

                    {/* Main Image Box: Full Image Display with NO Cutting */}
                    <div className="relative w-full min-h-[260px] sm:min-h-[300px] max-h-[420px] rounded-2xl overflow-hidden bg-stone-50 border-2 border-stone-200 hover:border-amber-500 transition-all flex flex-col items-center justify-center p-3 group">
                      {categoryImagePreview || formData.image_url ? (
                        <div className="relative w-full h-full flex flex-col items-center justify-center">
                          {/* Complete Image Rendered with object-contain (NEVER CROPPED) */}
                          <div className="w-full flex-1 flex items-center justify-center bg-stone-100/90 rounded-xl p-2 min-h-[200px] sm:min-h-[240px]">
                            <img
                              src={categoryImagePreview || resolveProductImage(formData.image_url)}
                              alt="Category Preview"
                              onError={(e) => handleImageError(e)}
                              className="max-h-[280px] sm:max-h-[330px] w-auto max-w-full object-contain rounded-xl shadow-xs mx-auto transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                          </div>

                          {/* Quick Action Controls Under Full Image */}
                          <div className="mt-3 flex items-center gap-2 w-full pt-1">
                            <button
                              type="button"
                              onClick={() => categoryFileInputRef.current?.click()}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-stone-100 text-stone-800 text-xs font-bold border border-stone-300 shadow-2xs transition-colors cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5 text-amber-600" />
                              <span>Change Image</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleRemoveImage}
                              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition-colors cursor-pointer"
                              title="Remove Image"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Empty Dropzone State */
                        <div
                          onClick={() => categoryFileInputRef.current?.click()}
                          className="flex flex-col items-center justify-center text-center p-6 cursor-pointer w-full"
                        >
                          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-700 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                            <Upload className="w-7 h-7" />
                          </div>
                          <p className="font-bold text-sm text-stone-900 mb-1">Upload Category Image</p>
                          <p className="text-xs text-stone-500 mb-3">Click or drop image (JPG, PNG, WebP up to 10MB)</p>
                          <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs transition-colors">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Browse File</span>
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Storefront Live Card Preview Box */}
                    <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/70 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-amber-950 flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5 text-amber-700" />
                          <span>Storefront Customer Preview</span>
                        </span>
                        <span className="text-[10px] font-semibold text-amber-800">Priority #{formData.order}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-stone-200 shadow-2xs flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-stone-100 shrink-0 overflow-hidden flex items-center justify-center border border-stone-200">
                          <img
                            src={categoryImagePreview || resolveProductImage(formData.image_url)}
                            alt="Thumb"
                            onError={(e) => handleImageError(e)}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-serif font-bold text-xs text-stone-900 truncate">
                            {formData.name || "Category Title"}
                          </h4>
                          <p className="text-[10px] text-stone-500 truncate">
                            {formData.tagline || "Tagline will display here"}
                          </p>
                        </div>
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: formData.accentColor || "#D97706" }}
                          title="Accent Indicator"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Sticky Footer Actions */}
              <div className="bg-stone-50/95 backdrop-blur-md border-t border-stone-200 px-6 py-4 flex items-center justify-between z-20 shrink-0 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
                <div className="hidden sm:flex items-center gap-2 text-xs text-stone-500">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Permanent Cloudinary storage • Never deleted on server restarts</span>
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-white hover:bg-stone-100 text-stone-700 font-semibold border border-stone-300 text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 transition-all cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving to Cloudinary...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>{editingCategory ? "Update Category" : "Create Category"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

