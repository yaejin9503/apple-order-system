"use client";

import Link, { useLinkStatus } from "next/link";
import { Apple, Loader2 } from "lucide-react";

export default function OrderNavButton() {
  return (
    <Link href="/order" prefetch>
      <OrderButton />
    </Link>
  );
}

function OrderButton() {
  const { pending } = useLinkStatus();
  return (
    <button
      disabled={pending}
      className="group relative bg-gradient-to-r from-red-600 to-orange-600 text-white px-8 py-4 sm:px-10 sm:py-5 md:px-12 md:py-6 rounded-full text-lg sm:text-xl md:text-2xl font-bold shadow-2xl hover:shadow-red-500/50 transition-all duration-300 hover:scale-105 active:scale-95 overflow-hidden disabled:opacity-80 disabled:cursor-wait disabled:hover:scale-100"
      style={{ fontFamily: "'Noto Sans KR', sans-serif" }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-orange-600 to-red-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

      <span className="relative flex items-center gap-2 sm:gap-3">
        {pending ? (
          <>
            <Loader2 className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 animate-spin" />
            주문 페이지로 이동중...
          </>
        ) : (
          <>
            <Apple className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 group-hover:rotate-12 transition-transform duration-300" />
            주문하러 가기
            <span className="inline-block group-hover:translate-x-2 transition-transform duration-300">
              →
            </span>
          </>
        )}
      </span>

      {!pending && (
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
      )}
    </button>
  );
}
