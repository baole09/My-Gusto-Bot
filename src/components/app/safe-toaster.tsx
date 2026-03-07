
'use client';

import { Toaster } from "@/components/ui/toaster";
import { useEffect, useState } from "react";

/**
 * Thành phần bao bọc Toaster để ngăn chặn lỗi Hydration.
 * Đảm bảo Toaster chỉ render sau khi component đã mounted trên client.
 */
export function SafeToaster() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return <Toaster />;
}
