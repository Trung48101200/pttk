"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { PaymentSession, Product, User, UserProfile } from "@/lib/types";
import { notify } from "@/lib/notify";
import { clearStoredAuth, loadStoredAuth } from "@/lib/auth";
import ShippingInfoDialog from "@/components/ShippingInfoDialog";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = Number(params.id);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [paymentSession, setPaymentSession] = useState<PaymentSession | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSubmittingPurchase, setIsSubmittingPurchase] = useState(false);
  const [purchaseMessage, setPurchaseMessage] = useState("");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [addingToCart, setAddingToCart] = useState(false);
  const [showShippingDialog, setShowShippingDialog] = useState(false);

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
    }
    const loadProduct = async () => {
      setLoading(true);
      try {
        const { data } = await api.get<Product>(`/api/products/${productId}`);
        setProduct(data);
        setActiveImageIndex(0);
      } catch (error) {
        notify(getErrorMessage(error, "Không tìm thấy sản phẩm"), "error");
        router.push("/");
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [productId, router]);

  const requireLogin = (message: string) => {
    if (!currentUser) {
      notify(message, "error");
      return false;
    }
    return true;
  };

  const handleQuickAddToCart = async () => {
    if (!product) return;
    if (!requireLogin("Đăng nhập để thêm sản phẩm vào giỏ hàng")) return;
    if (currentUser && product.seller?.id === currentUser.userId) {
      notify("Bạn không thể mua sản phẩm của chính mình", "error");
      return;
    }
    setAddingToCart(true);
    try {
      await api.post("/api/cart", { productId: product.id, quantity: 1 });
      notify("Đã thêm vào giỏ hàng", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Không thể thêm vào giỏ hàng"), "error");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleShippingConfirm = async () => {
    if (!product) return;
    setShowShippingDialog(false);
    try {
      const { data } = await api.post<PaymentSession>("/api/payments/session", {
        productId: product.id,
      });
      setPaymentSession(data);
      notify("Đã tạo mã VNPay, hãy quét để thanh toán", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Không tạo được mã VNPay"), "error");
    }
  };

  const startPayment = () => {
    if (!product) return;
    if (!requireLogin("Đăng nhập để tạo mã VNPay")) return;
    if (currentUser && product.seller?.id === currentUser.userId) {
      notify("Bạn không thể mua sản phẩm của chính mình", "error");
      return;
    }
    if (!userProfile?.address) {
      notify("Vui lòng cập nhật địa chỉ giao hàng trước khi thanh toán", "error");
      return;
    }
    setShowShippingDialog(true);
  };

  const confirmPayment = async () => {
    if (!paymentSession) return;
    if (!requireLogin("Đăng nhập để xác nhận thanh toán")) return;
    setIsConfirming(true);
    try {
      const { data } = await api.post<PaymentSession>(
        `/api/payments/${paymentSession.sessionId}/confirm`,
      );
      setPaymentSession(data);
      notify("VNPay đã xác nhận giao dịch", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Xác nhận thất bại"), "error");
    } finally {
      setIsConfirming(false);
    }
  };

  const submitPurchaseRequest = async () => {
    if (!product || !paymentSession) return;
    if (!requireLogin("Đăng nhập để gửi yêu cầu")) return;
    setIsSubmittingPurchase(true);
    try {
      await api.post("/api/purchases", {
        productId: product.id,
        message: purchaseMessage,
        paymentSessionId: paymentSession.sessionId,
      });
      notify("Đã gửi yêu cầu tới người bán", "success");
      setPaymentSession(null);
      setPurchaseMessage("");
    } catch (error) {
      notify(getErrorMessage(error, "Không thể gửi yêu cầu"), "error");
    } finally {
      setIsSubmittingPurchase(false);
    }
  };

  if (loading || !product) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 text-slate-600">
        <p>Đang tải thông tin sản phẩm...</p>
      </main>
    );
  }

  const hasSale = Boolean(product.saleoff && product.saleoff > 0);
  const finalPrice = hasSale
    ? Math.round(product.price * ((100 - (product.saleoff ?? 0)) / 100))
    : product.price;

  const thumbnails = product.images ?? [];
  const activeImage = thumbnails[activeImageIndex];

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 text-slate-900">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <Link href="/" className="text-indigo-600 hover:underline">
          Trang chủ
        </Link>
        <span>/</span>
        <span>{product.name}</span>
      </div>

      <section className="mt-6 grid gap-8 lg:grid-cols-[1.2fr,0.8fr]">
        <div className="space-y-6 rounded-3xl bg-white p-6 shadow">
          {activeImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeImage.url}
              alt={activeImage.alt ?? product.name}
              className="h-96 w-full rounded-2xl object-cover"
            />
          ) : (
            <div className="flex h-96 items-center justify-center rounded-2xl bg-slate-100 text-sm text-slate-500">
              Sản phẩm chưa có hình ảnh
            </div>
          )}

          {thumbnails.length > 1 && (
            <div className="flex gap-3 overflow-x-auto">
              {thumbnails.map((image, index) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={`${image.url}-${index}`}
                  src={image.url}
                  alt={image.alt ?? `${product.name} - ${index + 1}`}
                  onClick={() => setActiveImageIndex(index)}
                  className={`h-20 w-20 cursor-pointer rounded-xl object-cover ${index === activeImageIndex ? "ring-2 ring-indigo-500" : "opacity-70"}`}
                />
              ))}
            </div>
          )}

          <div>
            <h1 className="text-3xl font-semibold">{product.name}</h1>
            <p className="mt-2 text-sm text-slate-500">
              Người bán: <span className="font-medium text-slate-900">{product.seller?.fullName ?? "Ẩn danh"}</span>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <p className="text-3xl font-bold text-indigo-600">{formatCurrency(finalPrice)}</p>
              {hasSale && (
                <p className="text-sm text-slate-400 line-through">{formatCurrency(product.price)}</p>
              )}
              <StatusBadge status={product.status} />
            </div>
            <div className="mt-4 space-y-2 text-sm text-slate-600">
              <p>
                Danh mục:{" "}
                {product.categories?.length
                  ? product.categories.map((category) => category.name).join(", ")
                  : "Khác"}
              </p>
              <p>Tình trạng: {product.state}</p>
              <p>Số lượng còn: {product.quantity}</p>
              {product.note && <p>Ghi chú từ người bán: {product.note}</p>}
            </div>
            <p className="mt-6 text-base leading-relaxed text-slate-700">{product.detail}</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl bg-white p-6 shadow">
            <h2 className="text-xl font-semibold">Hành động nhanh</h2>
            <p className="mt-2 text-sm text-slate-500">
              Thêm sản phẩm vào giỏ hoặc đi tới trang thanh toán bằng VNPay.
            </p>
            <div className="mt-4 space-y-3">
              <button
                onClick={handleQuickAddToCart}
                disabled={
                  addingToCart ||
                  product.status !== "AVAILABLE" ||
                  Boolean(currentUser && product.seller?.id === currentUser.userId)
                }
                className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-40"
              >
                {currentUser && product.seller?.id === currentUser.userId
                  ? "Sản phẩm của bạn"
                  : addingToCart
                    ? "Đang thêm..."
                    : "Thêm vào giỏ hàng"}
              </button>
              <button
                onClick={startPayment}
                disabled={product.status !== "AVAILABLE"}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                Mua hàng
              </button>
            </div>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow">
            <h2 className="text-xl font-semibold">Theo dõi thanh toán</h2>
            {paymentSession ? (
              <div className="space-y-4">
                <div className="relative flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200 p-4">
                  <QRCodeSVG value={paymentSession.qrContent} size={180} />
                  <p className="text-sm text-slate-500">
                    Quét QR bằng ứng dụng VNPay/VietQR để thanh toán {formatCurrency(finalPrice)}.
                  </p>
                  {paymentSession.status === "PAID" && (
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                      VNPay đã xác nhận
                    </span>
                  )}
                </div>
                <button
                  onClick={confirmPayment}
                  disabled={paymentSession.status === "PAID" || isConfirming}
                  className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40"
                >
                  {paymentSession.status === "PAID"
                    ? "Thanh toán đã được xác nhận"
                    : isConfirming
                      ? "Đang xác nhận..."
                      : "Tôi đã thanh toán"}
                </button>

                {paymentSession.status === "PAID" && (
                  <div className="space-y-3 border-t border-slate-100 pt-4">
                    <textarea
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
                      rows={3}
                      placeholder="Lời nhắn tới người bán (tuỳ chọn)"
                      value={purchaseMessage}
                      onChange={(event) => setPurchaseMessage(event.target.value)}
                    />
                    <button
                      onClick={submitPurchaseRequest}
                      disabled={isSubmittingPurchase}
                      className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                    >
                      {isSubmittingPurchase ? "Đang gửi..." : "Gửi yêu cầu mua hàng"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Nhấn &quot;Tạo mã VNPay&quot; sau khi đăng nhập để nhận QR thanh toán.
              </p>
            )}
          </div>

          {currentUser && (
            <div className="rounded-3xl bg-white p-6 shadow">
              <h2 className="text-xl font-semibold">Chăm sóc tài khoản</h2>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                <p>Đang đăng nhập dưới tên: {currentUser.fullName}</p>
                <p>Email: {currentUser.email}</p>
                <button
                  onClick={() => {
                    clearStoredAuth();
                    setCurrentUser(null);
                    notify("Bạn đã đăng xuất", "info");
                  }}
                  className="text-sm font-medium text-rose-500 hover:underline"
                >
                  Đăng xuất tài khoản
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {product && (
        <ShippingInfoDialog
          isOpen={showShippingDialog}
          onClose={() => setShowShippingDialog(false)}
          product={product}
          userProfile={userProfile}
          onConfirm={handleShippingConfirm}
          onUpdateAddress={fetchUserProfile}
        />
      )}
    </main>
  );
}

const STATUS_LABEL: Record<Product["status"], string> = {
  AVAILABLE: "Có sẵn",
  PENDING_CONFIRMATION: "Đang xử lý",
  SOLD: "Đã bán",
};

function StatusBadge({ status }: { status: Product["status"] }) {
  const className = {
    AVAILABLE: "bg-emerald-50 text-emerald-700",
    PENDING_CONFIRMATION: "bg-amber-50 text-amber-700",
    SOLD: "bg-slate-100 text-slate-500",
  } as const;

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${className[status]}`}>
      {STATUS_LABEL[status]}
    </span>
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


