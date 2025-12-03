"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { CartItem, PaymentSession, User, UserProfile } from "@/lib/types";
import { notify } from "@/lib/notify";
import { loadStoredAuth } from "@/lib/auth";
import ShippingInfoDialog from "@/components/ShippingInfoDialog";

export default function CartPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);
  const [startingPaymentId, setStartingPaymentId] = useState<number | null>(null);
  const [confirmingPaymentId, setConfirmingPaymentId] = useState<number | null>(null);
  const [submittingPurchaseId, setSubmittingPurchaseId] = useState<number | null>(null);
  const [paymentSessions, setPaymentSessions] = useState<Record<number, PaymentSession>>({});
  const [purchaseMessages, setPurchaseMessages] = useState<Record<number, string>>({});
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [showShippingDialog, setShowShippingDialog] = useState(false);
  const [pendingPaymentItem, setPendingPaymentItem] = useState<CartItem | null>(null);

  const fetchUserProfile = async () => {
    try {
      const { data } = await api.get<UserProfile>("/api/users/me");
      setUserProfile(data);
    } catch (error) {
      // Ignore if not logged in
    }
  };

  useEffect(() => {
    const stored = loadStoredAuth();
    if (stored) {
      setCurrentUser(stored);
      fetchUserProfile();
      fetchCart();
    } else {
      setLoading(false);
    }
  }, []);

  const requireLogin = (message: string) => {
    if (!currentUser) {
      notify(message, "error");
      return false;
    }
    return true;
  };

  const fetchCart = async () => {
    setLoading(true);
    try {
      const { data } = await api.get<CartItem[]>("/api/cart");
      setCartItems(data);
      if (data.length === 0) {
        setSelectedItemId(null);
      } else if (!data.some((item) => item.id === selectedItemId)) {
        setSelectedItemId(data[0].id);
      }
    } catch (error) {
      notify(getErrorMessage(error, "Không thể tải giỏ hàng"), "error");
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId: number, quantity: number) => {
    setUpdatingItemId(itemId);
    try {
      await api.put(`/api/cart/${itemId}`, { quantity });
      await fetchCart();
    } catch (error) {
      notify(getErrorMessage(error, "Không thể cập nhật số lượng"), "error");
    } finally {
      setUpdatingItemId(null);
    }
  };

  const removeItem = async (itemId: number) => {
    setUpdatingItemId(itemId);
    try {
      await api.delete(`/api/cart/${itemId}`);
      await fetchCart();
      notify("Đã xoá sản phẩm khỏi giỏ hàng", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Không thể xoá sản phẩm"), "error");
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleShippingConfirm = async () => {
    if (!pendingPaymentItem) return;
    setShowShippingDialog(false);
    setStartingPaymentId(pendingPaymentItem.id);
    try {
      const { data } = await api.post<PaymentSession>("/api/payments/session", {
        productId: pendingPaymentItem.product.id,
      });
      setPaymentSessions((prev) => ({ ...prev, [pendingPaymentItem.id]: data }));
      notify("Đã tạo mã VNPay. Quét QR để thanh toán.", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Không thể tạo mã VNPay"), "error");
    } finally {
      setStartingPaymentId(null);
      setPendingPaymentItem(null);
    }
  };

  const startPayment = (item: CartItem) => {
    if (!requireLogin("Vui lòng đăng nhập để tạo mã thanh toán")) return;
    if (!userProfile?.address) {
      notify("Vui lòng cập nhật địa chỉ giao hàng trước khi thanh toán", "error");
      return;
    }
    setPendingPaymentItem(item);
    setShowShippingDialog(true);
  };

  const confirmPayment = async (itemId: number) => {
    const session = paymentSessions[itemId];
    if (!session) return;
    setConfirmingPaymentId(itemId);
    try {
      const { data } = await api.post<PaymentSession>(`/api/payments/${session.sessionId}/confirm`);
      setPaymentSessions((prev) => ({ ...prev, [itemId]: data }));
      notify("VNPay đã xác nhận thanh toán", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Không thể xác nhận thanh toán"), "error");
    } finally {
      setConfirmingPaymentId(null);
    }
  };

  const submitPurchaseRequest = async (item: CartItem) => {
    const session = paymentSessions[item.id];
    if (!session || session.status !== "PAID") {
      notify("Vui lòng thanh toán và xác nhận VNPay trước khi gửi yêu cầu", "error");
      return;
    }
    setSubmittingPurchaseId(item.id);
    try {
      await api.post("/api/purchases", {
        productId: item.product.id,
        paymentSessionId: session.sessionId,
        message: purchaseMessages[item.id] ?? "",
      });
      notify("Đã gửi yêu cầu mua hàng tới người bán", "success");
      setPurchaseMessages((prev) => ({ ...prev, [item.id]: "" }));
      setPaymentSessions((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      await fetchCart();
    } catch (error) {
      notify(getErrorMessage(error, "Không thể gửi yêu cầu mua hàng"), "error");
    } finally {
      setSubmittingPurchaseId(null);
    }
  };

  const handlePurchaseMessageChange = (itemId: number, value: string) => {
    setPurchaseMessages((prev) => ({ ...prev, [itemId]: value }));
  };

  const totalAmount = cartItems.reduce((sum, item) => {
    const saleoff = item.product.saleoff ?? 0;
    const finalPrice = Math.round(item.product.price * ((100 - saleoff) / 100));
    return sum + finalPrice * item.quantity;
  }, 0);

  if (!currentUser) {
    return (
      <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center gap-6 px-4 text-center">
        <h1 className="text-3xl font-semibold text-slate-900">Đăng nhập để xem giỏ hàng</h1>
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
          <h1 className="text-3xl font-semibold">Giỏ hàng của bạn</h1>
          <p className="mt-2 text-slate-500">
            Các sản phẩm đang chờ thanh toán. Bạn có thể chỉnh số lượng hoặc xoá sản phẩm khỏi giỏ.
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-600">
            <Link href="/" className="rounded-xl border border-slate-200 px-4 py-2 hover:bg-white">
              ← Tiếp tục mua sắm
            </Link>
            <Link href="/purchases" className="rounded-xl border border-slate-200 px-4 py-2 hover:bg-white">
              Đơn hàng của tôi
            </Link>
          </div>
        </header>

        <section className="rounded-3xl bg-white p-8 shadow">
          {loading ? (
            <p className="text-sm text-slate-500">Đang tải giỏ hàng...</p>
          ) : cartItems.length === 0 ? (
            <p className="text-sm text-slate-500">Giỏ hàng của bạn đang trống.</p>
          ) : (
            <div className="space-y-4">
              {cartItems.map((item) => {
                const product = item.product;
                const saleoff = product.saleoff ?? 0;
                const finalPrice = Math.round(product.price * ((100 - saleoff) / 100));
                const isSelected = selectedItemId === item.id;
                return (
                  <article
                    key={item.id}
                    className={`flex flex-col gap-4 rounded-2xl border p-4 lg:flex-row lg:items-center lg:justify-between ${
                      isSelected ? "border-indigo-300 bg-indigo-50/40" : "border-slate-100 bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <input
                        type="radio"
                        name="cart-selection"
                        className="mt-2"
                        checked={isSelected}
                        onChange={() => setSelectedItemId(item.id)}
                      />
                      {product.images?.[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.images[0].url}
                          alt={product.images[0].alt ?? product.name}
                          className="h-20 w-20 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-500">
                          No image
                        </div>
                      )}
                      <div>
                        <p className="text-lg font-semibold">{product.name}</p>
                        <p className="text-sm text-slate-500">
                          {product.seller?.fullName ?? "Ẩn danh"} • {product.state}
                        </p>
                        <p className="text-sm text-slate-500">
                          {saleoff > 0 && (
                            <span className="mr-2 text-xs text-rose-500">-{saleoff}%</span>
                          )}
                          {formatCurrency(finalPrice)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 text-sm">
                      <div className="flex items-center gap-2">
                        <label className="text-slate-500">Số lượng:</label>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(event) => updateQuantity(item.id, Number(event.target.value))}
                          disabled={updatingItemId === item.id}
                          className="w-20 rounded-xl border border-slate-200 px-3 py-1"
                        />
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        disabled={updatingItemId === item.id}
                        className="text-left text-sm text-rose-500 hover:underline disabled:opacity-40"
                      >
                        Xoá sản phẩm
                      </button>
                    </div>
                  </article>
                );
              })}

              <div className="flex flex-col items-end gap-2 border-t border-slate-100 pt-4 text-right">
                <p className="text-sm text-slate-500">
                  Tổng cộng ({cartItems.length} sản phẩm):{" "}
                  <span className="text-2xl font-semibold text-indigo-600">
                    {formatCurrency(totalAmount)}
                  </span>
                </p>
                <p className="text-sm text-slate-500">
                  Chọn sản phẩm trong giỏ, sau đó nhấn “Thanh toán VNPay” bên dưới để hoàn tất.
                </p>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white p-8 shadow">
          <h2 className="text-2xl font-semibold">Thanh toán VNPay</h2>
          {cartItems.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Giỏ hàng trống, hãy thêm sản phẩm trước khi thanh toán.</p>
          ) : selectedItemId ? (
            (() => {
              const selectedItem = cartItems.find((item) => item.id === selectedItemId);
              if (!selectedItem) {
                return (
                  <p className="mt-4 text-sm text-slate-500">
                    Sản phẩm đã được cập nhật. Vui lòng chọn lại một sản phẩm để thanh toán.
                  </p>
                );
              }
              const saleoff = selectedItem.product.saleoff ?? 0;
              const finalPrice = Math.round(selectedItem.product.price * ((100 - saleoff) / 100));
              const session = paymentSessions[selectedItem.id];
              return (
                <div className="mt-6 space-y-4">
                  <div className="rounded-2xl border border-slate-100 p-4">
                    <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Sản phẩm đã chọn</p>
                    <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-lg font-semibold">{selectedItem.product.name}</p>
                        <p className="text-sm text-slate-500">
                          {selectedItem.product.seller?.fullName ?? "Ẩn danh"} • {selectedItem.product.state}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-semibold text-indigo-600">{formatCurrency(finalPrice)}</p>
                        {saleoff > 0 && (
                          <p className="text-sm text-slate-400 line-through">
                            {formatCurrency(selectedItem.product.price)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-slate-100 p-4">
                    <button
                      onClick={() => startPayment(selectedItem)}
                      disabled={
                        startingPaymentId === selectedItem.id ||
                        selectedItem.product.status !== "AVAILABLE" ||
                        Boolean(currentUser && selectedItem.product.seller?.id === currentUser.userId)
                      }
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                    >
                      {currentUser && selectedItem.product.seller?.id === currentUser.userId
                        ? "Sản phẩm của bạn"
                        : startingPaymentId === selectedItem.id
                          ? "Đang tạo mã..."
                          : "Thanh toán cho sản phẩm đã chọn"}
                    </button>

                    {session && (
                      <div className="space-y-3 rounded-2xl border border-dashed border-slate-200 p-4">
                        <div className="flex flex-col items-center gap-3">
                          <QRCodeSVG value={session.qrContent} size={160} />
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              session.status === "PAID" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {session.status === "PAID" ? "VNPay đã xác nhận" : "Đang chờ thanh toán"}
                          </span>
                        </div>
                        <button
                          onClick={() => confirmPayment(selectedItem.id)}
                          disabled={confirmingPaymentId === selectedItem.id || session.status === "PAID"}
                          className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40"
                        >
                          {session.status === "PAID"
                            ? "Thanh toán đã xác nhận"
                            : confirmingPaymentId === selectedItem.id
                              ? "Đang xác nhận..."
                              : "Tôi đã thanh toán"}
                        </button>

                        {session.status === "PAID" && (
                          <div className="space-y-3 border-t border-slate-100 pt-3">
                            <textarea
                              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                              rows={3}
                              placeholder="Lời nhắn tới người bán (tuỳ chọn)"
                              value={purchaseMessages[selectedItem.id] ?? ""}
                              onChange={(event) =>
                                handlePurchaseMessageChange(selectedItem.id, event.target.value)
                              }
                            />
                            <button
                              onClick={() => submitPurchaseRequest(selectedItem)}
                              disabled={submittingPurchaseId === selectedItem.id}
                              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                            >
                              {submittingPurchaseId === selectedItem.id
                                ? "Đang gửi yêu cầu..."
                                : "Gửi yêu cầu mua hàng"}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            <p className="mt-4 text-sm text-slate-500">Vui lòng chọn một sản phẩm trong giỏ để thanh toán.</p>
          )}
        </section>
      </div>

      {pendingPaymentItem && (
        <ShippingInfoDialog
          isOpen={showShippingDialog}
          onClose={() => {
            setShowShippingDialog(false);
            setPendingPaymentItem(null);
          }}
          product={pendingPaymentItem.product}
          userProfile={userProfile}
          onConfirm={handleShippingConfirm}
          onUpdateAddress={fetchUserProfile}
        />
      )}
    </main>
  );
}

function formatCurrency(value: number) {
  return value.toLocaleString("vi-VN", { style: "currency", currency: "VND" });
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


