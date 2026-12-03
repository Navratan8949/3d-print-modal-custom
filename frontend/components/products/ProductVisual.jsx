"use client";

import { useState, useEffect } from "react";
import { resolveProductImage, handleImageError, DEFAULT_PLACEHOLDER_IMAGE } from "@/lib/imageUtils";

const IMAGE_MAP = {
  "figurine-couple": "/images/products/custiom_3d_miniture.jpeg",
  "miniature-female": "/images/products/custiom_3d_miniture.jpeg",
  "miniature-male": "/images/products/custiom_3d_miniture.jpeg",
  "figurine-solo": "/images/products/custiom_3d_miniture.jpeg",
  "figurine-fullbody": "/images/products/custiom_3d_miniture.jpeg",
};

export default function ProductVisual({
  src = null,
  imageKey = "figurine-couple",
  alt = "Prime3Dworld 3D Printed Creation",
  className = "",
  aspectRatio = "4/3",
  priority = false,
}) {
  const initialResolved = resolveProductImage(src || IMAGE_MAP[imageKey] || DEFAULT_PLACEHOLDER_IMAGE);
  const [currentSrc, setCurrentSrc] = useState(initialResolved);

  useEffect(() => {
    setCurrentSrc(resolveProductImage(src || IMAGE_MAP[imageKey] || DEFAULT_PLACEHOLDER_IMAGE));
  }, [src, imageKey]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-white flex items-center justify-center group ${className}`}
      style={{ aspectRatio }}
      role="img"
      aria-label={alt}
    >
      <img
        src={currentSrc}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        onError={(e) => handleImageError(e)}
        className="w-full h-full object-contain object-center transition-transform duration-500 ease-out group-hover:scale-105 p-1"
      />
    </div>
  );
}
