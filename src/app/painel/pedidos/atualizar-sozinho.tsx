"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Recarrega a lista a cada 30 s enquanto a aba está visível, para pedidos novos aparecerem. */
export function AtualizarSozinho() {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [router]);
  return null;
}
