"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { Product, PurchaseRequest, User } from "@/lib/types";
import { notify } from "@/lib/notify";
import { loadStoredAuth } from "@/lib/auth";

type PurchaseWithProduct = PurchaseRequest & {
  product?: Product;
};

export default function PurchasesPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [purchases, setPurchases] = useState<PurchaseWithProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = loadStoredAuth();
    if (stored) {
      setCurrentUser(stored);
      fetchData();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [purchaseRes, productRes] = await Promise.all([
        api.get<PurchaseRequest[]>("/api/purchases/mine"),
        api.get<Product[]>("/api/products"),
      ]);
      const merged: PurchaseWithProduct[] = purchaseRes.data.map((purchase) => ({
        ...purchase,
        product: productRes.data.find((product) => product.id === purchase.productId),
      }));
      setPurchases(merged);
    } catch (error) {
      notify(getErrorMessage(error, "Không thể tải đơn hàng đã mua"), "error");
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) {
    return (
      <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center gap-6 px-4 text-center">
        <h1 className="text-3xl font-semibold text-slate-900">Đăng nhập để xem đơn hàng</h1>
        <Link
          href="/"
          className="rounded-xl bg-indigo-600 px-6 py-3 font-medium text-white transition hover:bg-indigo-500"
        >
          Quay lại trang chủ
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="rounded-3xl bg-white p-8 shadow">
          <h1 className="text-3xl font-semibold">Đơn hàng đã mua</h1>
          <p className="mt-2 text-slate-500">
            Theo dõi các yêu cầu đã gửi tới người bán và trạng thái xử lý tương ứng.
          </p>
        </header>

        <section className="rounded-3xl bg-white p-8 shadow">
          {loading ? (
            <p className="text-sm text-slate-500">Đang tải dữ liệu...</p>
          ) : purchases.length === 0 ? (
            <p className="text-sm text-slate-500">Bạn chưa có đơn hàng nào.</p>
          ) : (
            <div className="space-y-4">
              {purchases.map((purchase) => (
                <article key={purchase.id} className="rounded-2xl border border-slate-100 p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="text-sm text-slate-500">
                        Mã yêu cầu #{purchase.id.toString().padStart(4, "0")}
                      </p>
                      <h2 className="text-xl font-semibold">
                        {purchase.product?.name ?? `Sản phẩm #${purchase.productId}`}
                      </h2>
                      <p className="text-sm text-slate-500">
                        Gửi lúc: {new Date(purchase.requestedAt).toLocaleString("vi-VN")}
                      </p>
                      {purchase.message && (
                        <p className="text-sm text-slate-500">Lời nhắn: {purchase.message}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          purchase.status === "ACCEPTED"
                            ? "bg-emerald-50 text-emerald-600"
                            : purchase.status === "REJECTED"
                              ? "bg-rose-50 text-rose-600"
                              : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {purchase.status === "ACCEPTED"
                          ? "Đã chấp nhận"
                          : purchase.status === "REJECTED"
                            ? "Đã từ chối"
                            : "Chờ người bán"}
                      </span>
                      <p className="mt-2 text-sm text-slate-500">
                        Phiên thanh toán: {purchase.paymentSessionId}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function getErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) {
      return data.message;
    }
  }
  return fallback;
}


