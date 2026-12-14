"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Order } from "@/src/types/order";

export default function AdminStatsClient({ orders }: { orders: Order[] }) {
  const stats = useMemo(() => {
    const paidOrders = orders.filter((o) => o.paid && !o.cancelled);

    const totalSales = paidOrders.reduce(
      (sum, o) => sum + (o.unit_price ?? 0) * (o.quantity ?? 0),
      0,
    );
    const totalCount = paidOrders.length;

    const monthlyMap = new Map<string, { amount: number; count: number }>();
    for (const o of paidOrders) {
      const d = new Date(o.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const existing = monthlyMap.get(key) ?? { amount: 0, count: 0 };
      existing.amount += (o.unit_price ?? 0) * (o.quantity ?? 0);
      existing.count += 1;
      monthlyMap.set(key, existing);
    }
    const monthly = Array.from(monthlyMap.entries())
      .map(([month, v]) => ({ month, ...v }))
      .sort((a, b) => b.month.localeCompare(a.month));

    return { totalSales, totalCount, monthly };
  }, [orders]);

  const chartData = useMemo(
    () => [...stats.monthly].reverse(),
    [stats.monthly],
  );

  const formatWon = (n: number) => `${n.toLocaleString("ko-KR")}원`;
  const formatCompactWon = (n: number) => {
    if (n >= 100_000_000) return `${(n / 100_000_000).toFixed(1)}억`;
    if (n >= 10_000) return `${(n / 10_000).toFixed(0)}만`;
    return n.toLocaleString("ko-KR");
  };

  return (
    <div
      className="min-h-screen bg-gray-100 p-4 sm:p-6"
      style={{ fontFamily: "'Noto Sans KR', sans-serif" }}
    >
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <h1 className="max-[480px]:text-lg text-2xl sm:text-3xl font-black text-red-700 flex items-center gap-2">
            <BarChart3 className="max-[480px]:w-5 max-[480px]:h-5 w-7 h-7 sm:w-8 sm:h-8" />
            판매 통계
          </h1>
          <Link
            href="/admin"
            className="flex items-center gap-1 sm:gap-2 bg-gray-700 hover:bg-gray-800 text-white px-3 py-2 sm:px-4 max-[480px]:px-2 max-[480px]:py-1.5 rounded-full text-sm max-[480px]:text-xs font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4 max-[480px]:w-3.5 max-[480px]:h-3.5" />
            주문 관리
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          <div className="bg-white rounded-2xl shadow-lg p-5 border-l-4 border-blue-500">
            <p className="text-sm font-bold text-gray-500 mb-1">
              총 판매금액 (입금완료 기준)
            </p>
            <p className="text-3xl sm:text-4xl font-black text-blue-700">
              {formatWon(stats.totalSales)}
            </p>
          </div>
          <div className="bg-white rounded-2xl shadow-lg p-5 border-l-4 border-green-500">
            <p className="text-sm font-bold text-gray-500 mb-1">총 판매건수</p>
            <p className="text-3xl sm:text-4xl font-black text-green-700">
              {stats.totalCount.toLocaleString("ko-KR")}건
            </p>
          </div>
        </div>

        {chartData.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-5 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-black text-gray-800">
                월별 판매 추이
              </h2>
            </div>
            <div style={{ width: "100%", height: 320 }}>
              <ResponsiveContainer>
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 10, bottom: 0, left: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: "#6b7280" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#6b7280" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={formatCompactWon}
                    width={56}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(59, 130, 246, 0.08)" }}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e5e7eb",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                      fontSize: 13,
                    }}
                    labelStyle={{ fontWeight: 700, color: "#111827" }}
                    formatter={(value, name) => {
                      const n = Number(value);
                      if (name === "amount")
                        return [formatWon(n), "판매금액"];
                      return [`${n.toLocaleString("ko-KR")}건`, "건수"];
                    }}
                  />
                  <Bar
                    dataKey="amount"
                    fill="#2563eb"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={64}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-200 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-red-600" />
            <h2 className="text-lg font-black text-gray-800">월별 판매</h2>
          </div>
          {stats.monthly.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              판매 데이터가 없습니다.
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">
                    월
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-600 uppercase">
                    건수
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-600 uppercase">
                    판매금액
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {stats.monthly.map((m) => (
                  <tr key={m.month} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-bold text-gray-800">
                      {m.month}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-700">
                      {m.count.toLocaleString("ko-KR")}건
                    </td>
                    <td className="px-4 py-3 text-sm text-right font-bold text-blue-700">
                      {formatWon(m.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
