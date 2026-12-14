"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Image as ImageIcon } from "lucide-react";
import * as htmlToImage from "html-to-image";
import QRCode from "qrcode";
import { Product, ProductCategory } from "@/src/types/product";
import {
  PRODUCT_CATEGORIES,
  ProductCategoryMeta,
  formatPrice,
} from "@/src/libs/productCategories";

const POSTER_WIDTH = 1240;
const POSTER_HEIGHT = 1754;
const ORDER_URL = "https://sh-order-system.vercel.app/";
const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=Gaegu:wght@400;700&family=Nanum+Pen+Script&family=Noto+Sans+KR:wght@400;500;700;900&family=Noto+Serif+KR:wght@400;700;900&display=swap";

let cachedFontEmbedCss: string | null = null;

async function getFontEmbedCss(): Promise<string> {
  if (cachedFontEmbedCss) return cachedFontEmbedCss;
  const cssRes = await fetch(GOOGLE_FONTS_URL);
  const cssText = await cssRes.text();
  const urls = Array.from(
    new Set(
      Array.from(cssText.matchAll(/url\((https:\/\/[^)]+)\)/g)).map(
        (m) => m[1],
      ),
    ),
  );
  const pairs = await Promise.all(
    urls.map(async (url) => {
      const res = await fetch(url);
      const blob = await res.blob();
      const dataUri = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      return [url, dataUri] as const;
    }),
  );
  let inlined = cssText;
  for (const [url, dataUri] of pairs) {
    inlined = inlined.split(url).join(dataUri);
  }
  cachedFontEmbedCss = inlined;
  return inlined;
}

const accountNumber = process.env.NEXT_PUBLIC_ACCOUNT ?? "0000-0000-0000";
const phoneNumber = formatPhone(
  process.env.NEXT_PUBLIC_SONG_PHONE ?? "010-0000-0000",
);

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return raw;
}

const ACCENT_COLORS: Record<ProductCategoryMeta["color"], string> = {
  red: "#b23a2a",
  orange: "#c2410c",
  purple: "#7e22ce",
  green: "#15803d",
};

export default function PosterClient({ products }: { products: Product[] }) {
  const posterRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [downloading, setDownloading] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const grouped: Record<ProductCategory, Product[]> = {
    apple_5kg: [],
    apple_10kg: [],
    blueberry_1kg: [],
    pumpkin_10kg: [],
  };
  for (const p of products) {
    grouped[p.category]?.push(p);
  }
  const visibleCategories = PRODUCT_CATEGORIES.filter(
    (cat) => grouped[cat.key].length > 0,
  );

  useEffect(() => {
    QRCode.toDataURL(ORDER_URL, {
      width: 480,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#3f2b1a", light: "#fdf8eeff" },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, []);

  useEffect(() => {
    const updateScale = () => {
      const maxPreviewWidth = Math.min(window.innerWidth - 48, 540);
      setScale(maxPreviewWidth / POSTER_WIDTH);
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  const handleDownload = async () => {
    if (!posterRef.current) return;
    setDownloading(true);
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([
          document.fonts.load("68px 'Bagel Fat One'"),
          document.fonts.load("54px 'Nanum Pen Script'"),
          document.fonts.load("700 34px 'Noto Serif KR'"),
          document.fonts.load("500 30px 'Noto Sans KR'"),
        ]);
        await document.fonts.ready;
      }
      const fontEmbedCSS = await getFontEmbedCss();
      const dataUrl = await htmlToImage.toPng(posterRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#faf5ec",
        skipFonts: true,
        fontEmbedCSS,
        width: POSTER_WIDTH,
        height: POSTER_HEIGHT,
        style: {
          transform: "none",
          position: "static",
          top: "auto",
          left: "auto",
        },
      });
      const link = document.createElement("a");
      const today = new Date();
      const stamp = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;
      link.download = `songha-poster-${stamp}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      alert(`포스터 생성 실패: ${String(err)}`);
    } finally {
      setDownloading(false);
    }
  };

  const seasonLabel = getSeasonLabel(new Date());

  return (
    <div
      className="min-h-screen bg-gray-100 p-4 sm:p-6"
      style={{ fontFamily: "'Noto Sans KR', sans-serif" }}
    >
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-4 sm:mb-6 gap-2 flex-wrap">
          <h1 className="max-[480px]:text-lg text-2xl sm:text-3xl font-black text-red-700 flex items-center gap-2">
            <ImageIcon className="max-[480px]:w-5 max-[480px]:h-5 w-7 h-7 sm:w-8 sm:h-8" />
            포스터 생성
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              disabled={
                downloading ||
                visibleCategories.length === 0 ||
                !imageLoaded ||
                !qrDataUrl
              }
              className="flex items-center gap-1 sm:gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-3 py-2 sm:px-4 max-[480px]:px-2 max-[480px]:py-1.5 rounded-full text-sm max-[480px]:text-xs font-bold transition-colors"
            >
              <Download className="w-4 h-4 max-[480px]:w-3.5 max-[480px]:h-3.5" />
              {downloading ? "생성중..." : "PNG 다운로드"}
            </button>
            <Link
              href="/admin"
              className="flex items-center gap-1 sm:gap-2 bg-gray-700 hover:bg-gray-800 text-white px-3 py-2 sm:px-4 max-[480px]:px-2 max-[480px]:py-1.5 rounded-full text-sm max-[480px]:text-xs font-bold transition-colors"
            >
              <ArrowLeft className="w-4 h-4 max-[480px]:w-3.5 max-[480px]:h-3.5" />
              주문 관리
            </Link>
          </div>
        </div>

        <p className="text-sm text-gray-600 mb-4">
          홈에 노출중인 가격으로 생성됩니다. 가격을 바꾸려면{" "}
          <Link href="/admin/products" className="text-blue-700 underline">
            상품 관리
          </Link>
          에서 수정하세요.
        </p>

        {visibleCategories.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center text-gray-500">
            활성화된 상품이 없습니다.
          </div>
        ) : (
          <div
            className="relative mx-auto shadow-2xl rounded-lg overflow-hidden"
            style={{
              width: POSTER_WIDTH * scale,
              height: POSTER_HEIGHT * scale,
            }}
          >
            <div
              ref={posterRef}
              style={{
                width: POSTER_WIDTH,
                height: POSTER_HEIGHT,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                position: "absolute",
                top: 0,
                left: 0,
                fontFamily: "'Noto Sans KR', sans-serif",
                background:
                  "radial-gradient(ellipse at top, #fdf8ee 0%, #f3ead6 100%)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {/* HERO: Products */}
              <div
                style={{
                  padding: "90px 80px 20px",
                  display: "grid",
                  gap: 36,
                }}
              >
                {visibleCategories.map((cat) => (
                  <PosterCategoryBlock
                    key={cat.key}
                    category={cat}
                    products={grouped[cat.key]}
                  />
                ))}
              </div>

              {/* Contact info */}
              <div
                style={{
                  padding: "28px 80px 8px",
                  textAlign: "center",
                  display: "grid",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    fontSize: 30,
                    fontWeight: 600,
                    color: "#3f2b1a",
                    letterSpacing: 1,
                  }}
                >
                  <span style={{ marginRight: 10 }}>💳</span>
                  계좌 :{" "}
                  <span style={{ marginLeft: 6 }}>카카오뱅크 송상은</span>{" "}
                  <span
                    style={{
                      fontFamily: "'Noto Sans KR', sans-serif",
                      fontWeight: 700,
                      color: "#b23a2a",
                      marginLeft: 6,
                      letterSpacing: 1,
                    }}
                  >
                    {accountNumber}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 30,
                    fontWeight: 600,
                    color: "#3f2b1a",
                    letterSpacing: 1,
                  }}
                >
                  <span style={{ marginRight: 10 }}>📞</span>
                  연락처 :{" "}
                  <span
                    style={{
                      fontFamily: "'Noto Sans KR', sans-serif",
                      fontWeight: 700,
                      color: "#b23a2a",
                      marginLeft: 6,
                      letterSpacing: 1,
                    }}
                  >
                    {phoneNumber}
                  </span>
                </div>
              </div>

              {/* Divider */}
              <div style={{ padding: "20px 80px 10px" }}>
                <DividerLabel label={seasonLabel} />
              </div>

              {/* Farm name + QR — under the divider */}
              <div
                style={{
                  padding: "18px 80px 24px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 18,
                }}
              >
                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 700,
                    color: "#b23a2a",
                    letterSpacing: 10,
                    paddingLeft: 10,
                    fontFamily:
                      "'Noto Serif KR', 'Nanum Myeongjo', 'Noto Sans KR', serif",
                  }}
                >
                  송하농장
                </div>
                {qrDataUrl && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 8,
                      background: "#fdf8ee",
                      border: "3px solid #a37c4a",
                      borderRadius: 16,
                      padding: "16px 16px 10px",
                    }}
                  >
                    <img
                      src={qrDataUrl}
                      alt="주문 페이지 QR"
                      width={200}
                      height={200}
                      style={{ display: "block" }}
                    />
                    <div
                      style={{
                        fontSize: 22,
                        color: "#5c4327",
                        fontWeight: 600,
                        letterSpacing: 2,
                      }}
                    >
                      스캔하여 주문하기
                    </div>
                  </div>
                )}
              </div>

              {/* Hero photo */}
              <div
                style={{
                  width: "100%",
                  flex: 1,
                  minHeight: 0,
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <img
                  src="/poster-apple.jpg"
                  alt=""
                  crossOrigin="anonymous"
                  onLoad={() => setImageLoaded(true)}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(180deg, rgba(253,248,238,0.55) 0%, rgba(253,248,238,0) 20%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.4) 100%)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    bottom: 26,
                    left: 0,
                    right: 0,
                    textAlign: "center",
                    color: "white",
                    fontSize: 26,
                    fontWeight: 600,
                    letterSpacing: 4,
                    textShadow: "0 2px 8px rgba(0,0,0,0.6)",
                  }}
                >
                  ** 전부 택배비 포함
                </div>
              </div>

            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DividerLabel({ label }: { label: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 28,
      }}
    >
      <div
        style={{
          flex: "0 1 200px",
          height: 1,
          background: "#a37c4a",
        }}
      />
      <div
        style={{
          fontSize: 26,
          letterSpacing: 6,
          color: "#5c4327",
          fontWeight: 600,
        }}
      >
        {label}
      </div>
      <div
        style={{
          flex: "0 1 200px",
          height: 1,
          background: "#a37c4a",
        }}
      />
    </div>
  );
}

function PosterCategoryBlock({
  category,
  products,
}: {
  category: ProductCategoryMeta;
  products: Product[];
}) {
  const accent = ACCENT_COLORS[category.color];
  return (
    <div
      style={{
        background: "rgba(255, 255, 255, 0.65)",
        border: `2px solid ${accent}33`,
        borderRadius: 16,
        padding: "28px 36px",
        boxShadow: "0 4px 18px rgba(139, 94, 60, 0.08)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "center",
          gap: 14,
          marginBottom: 20,
          borderBottom: `1px dashed ${accent}55`,
          paddingBottom: 16,
        }}
      >
        <span style={{ fontSize: 44 }}>{category.emoji}</span>
        <span
          style={{
            fontSize: 68,
            fontWeight: 400,
            color: accent,
            letterSpacing: 4,
            fontFamily: "'Bagel Fat One', 'Noto Sans KR', sans-serif",
          }}
        >
          {category.title.replace("키로", "kg")} {category.name}
        </span>
      </div>
      <div style={{ display: "grid", gap: 14 }}>
        {products.map((product) => (
          <div
            key={product.id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 24,
            }}
          >
            <div
              style={{
                fontSize: 44,
                color: "#3f2b1a",
                fontWeight: 400,
                letterSpacing: 1,
                fontFamily: "'Bagel Fat One', 'Noto Sans KR', sans-serif",
              }}
            >
              {product.label}
            </div>
            <div
              style={{
                flex: 1,
                borderBottom: "2px dotted #bda680",
                margin: "0 16px",
                transform: "translateY(-6px)",
              }}
            />
            <div
              style={{
                fontSize: 48,
                fontWeight: 400,
                color: accent,
                letterSpacing: 1,
                fontFamily: "'Bagel Fat One', 'Noto Sans KR', sans-serif",
              }}
            >
              {formatPrice(product.price)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function getSeasonLabel(date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  let season = "AUTUMN";
  if (month >= 3 && month <= 5) season = "SPRING";
  else if (month >= 6 && month <= 8) season = "SUMMER";
  else if (month >= 9 && month <= 11) season = "AUTUMN";
  else season = "WINTER";
  return `${year} ${season} LIMITED`;
}
