"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { Address, Product, User, UserProfile } from "@/lib/types";
import { notify, requestNotificationPermission } from "@/lib/notify";
import { clearStoredAuth, loadStoredAuth, persistAuth } from "@/lib/auth";
import AddressForm from "@/components/AddressForm";

const initialRegisterForm = {
  fullName: "",
  email: "",
  password: "",
  phone: "",
  bankAccountNumber: "",
  bankName: "",
};

const initialLoginForm = {
  email: "",
  password: "",
};

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [registerForm, setRegisterForm] = useState(initialRegisterForm);
  const [loginForm, setLoginForm] = useState(initialLoginForm);
  const [authLoading, setAuthLoading] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [addingProductId, setAddingProductId] = useState<number | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState<Address>({
    street: "",
    ward: "",
    district: "",
    city: "",
    province: "",
    postalCode: "",
  });
  const [updatingAddress, setUpdatingAddress] = useState(false);

  const loadProducts = async (keyword?: string) => {
    setLoadingProducts(true);
    try {
      const { data } = await api.get<Product[]>("/api/products", {
        params: keyword ? { q: keyword } : undefined,
      });
      setProducts(data);
    } catch (error) {
      notify(getErrorMessage(error, "Không thể tải danh sách sản phẩm"), "error");
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchUserProfile = async () => {
    try {
      const { data } = await api.get<UserProfile>("/api/users/me");
      setUserProfile(data);
      if (data.address) {
        setAddressForm(data.address);
      }
    } catch (error) {
      notify(getErrorMessage(error, "Không thể tải thông tin người dùng"), "error");
    }
  };

  useEffect(() => {
    requestNotificationPermission();
    const stored = loadStoredAuth();
    if (stored) {
      setCurrentUser(stored);
      fetchUserProfile();
    }
    loadProducts().catch(() => notify("Không thể tải sản phẩm", "error"));
  }, []);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const keyword = searchTerm.trim();
    await loadProducts(keyword || undefined);
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthLoading(true);
    try {
      const { data } = await api.post<User>("/api/auth/register", registerForm);
      persistAuth(data);
      setCurrentUser(data);
      setRegisterForm(initialRegisterForm);
      notify("Đăng ký thành công! Bạn có thể bắt đầu giao dịch ngay.", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Đăng ký thất bại"), "error");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthLoading(true);
    try {
      const { data } = await api.post<User>("/api/auth/login", loginForm);
      persistAuth(data);
      setCurrentUser(data);
      setLoginForm(initialLoginForm);
      await fetchUserProfile();
      notify("Đăng nhập thành công", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Đăng nhập thất bại"), "error");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUpdatingAddress(true);
    try {
      await api.put("/api/users/me/address", addressForm);
      await fetchUserProfile();
      setShowAddressForm(false);
      notify("Đã cập nhật địa chỉ thành công", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Không thể cập nhật địa chỉ"), "error");
    } finally {
      setUpdatingAddress(false);
    }
  };

  const handleLogout = () => {
    clearStoredAuth();
    setCurrentUser(null);
    notify("Bạn đã đăng xuất", "info");
  };

  const requireLogin = (message: string) => {
    if (!currentUser) {
      notify(message, "error");
      return false;
    }
    return true;
  };

  const handleQuickAddToCart = async (productId: number) => {
    if (!requireLogin("Đăng nhập để thêm sản phẩm vào giỏ hàng")) return;
    setAddingProductId(productId);
    try {
      await api.post("/api/cart", { productId, quantity: 1 });
      notify("Đã thêm sản phẩm vào giỏ hàng", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Không thể thêm vào giỏ hàng"), "error");
    } finally {
      setAddingProductId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-10">
        <header className="rounded-3xl bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-400 p-10 text-white shadow-xl">
          <p className="text-sm uppercase tracking-[0.3em]">Reuse Market</p>
          <h1 className="mt-2 text-4xl font-semibold">Đăng ký, đăng nhập và khám phá đồ cũ chất lượng</h1>
          <p className="mt-4 max-w-3xl text-lg text-white/90">
            Tạo tài khoản, cập nhật thông tin ngân hàng và đăng bán những món đồ đã qua sử dụng. Người mua dễ dàng
            tìm kiếm sản phẩm, xem chi tiết và thanh toán qua VNPay QR an toàn.
          </p>
        </header>

        <section className="rounded-3xl bg-white p-8 shadow">
          <h2 className="text-2xl font-semibold">
            {currentUser ? "Tài khoản của bạn" : "Đăng ký / Đăng nhập để giao dịch"}
          </h2>
          {currentUser ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-6">
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Thông tin nhanh</p>
                <p className="mt-2 text-2xl font-semibold">{currentUser.fullName}</p>
                <p className="text-sm text-slate-500">{currentUser.email}</p>
                <p className="text-sm text-slate-500">
                  {currentUser.phone ? `SĐT: ${currentUser.phone}` : "Chưa cập nhật số điện thoại"}
                </p>
                <p className="text-sm text-slate-500">
                  {currentUser.bankAccountNumber
                    ? `Tài khoản ngân hàng: ${currentUser.bankAccountNumber} • ${currentUser.bankName ?? "Chưa rõ"}`
                    : "Chưa khai báo tài khoản ngân hàng. Hãy cập nhật trước khi đăng bán."}
                </p>
                <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-700">Địa chỉ giao hàng</p>
                      {userProfile?.address ? (
                        <p className="mt-1 text-sm text-slate-600">
                          {[
                            userProfile.address.street,
                            userProfile.address.ward,
                            userProfile.address.district,
                            userProfile.address.city,
                            userProfile.address.province,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      ) : (
                        <p className="mt-1 text-sm text-amber-600">Chưa cập nhật địa chỉ</p>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        if (userProfile?.address) {
                          setAddressForm(userProfile.address);
                        }
                        setShowAddressForm(!showAddressForm);
                      }}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                    >
                      {showAddressForm ? "Ẩn" : userProfile?.address ? "Sửa địa chỉ" : "Thêm địa chỉ"}
                    </button>
                  </div>
                  {showAddressForm && (
                    <form onSubmit={handleUpdateAddress} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                      <AddressForm address={addressForm} onChange={setAddressForm} />
                      <div className="flex gap-3">
                        <button
                          type="submit"
                          disabled={updatingAddress}
                          className="flex-1 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                        >
                          {updatingAddress ? "Đang lưu..." : "Lưu địa chỉ"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddressForm(false)}
                          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  )}
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/sell"
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
                  >
                    Đăng bán & cập nhật ngân hàng
                  </Link>
                  <Link
                    href="/seller"
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white"
                  >
                    Quản lý đơn hàng
                  </Link>
                  <Link
                    href="/cart"
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white"
                  >
                    Giỏ hàng
                  </Link>
                  <Link
                    href="/purchases"
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white"
                  >
                    Đơn đã mua
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    Đăng xuất
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <form className="space-y-3 rounded-2xl border border-slate-100 p-5" onSubmit={handleRegister}>
                <p className="text-sm font-semibold text-slate-600">Đăng ký tài khoản</p>
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  placeholder="Họ và tên"
                  value={registerForm.fullName}
                  onChange={(event) =>
                    setRegisterForm((prev) => ({
                      ...prev,
                      fullName: event.target.value,
                    }))
                  }
                  required
                />
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  placeholder="Email"
                  type="email"
                  value={registerForm.email}
                  onChange={(event) =>
                    setRegisterForm((prev) => ({
                      ...prev,
                      email: event.target.value,
                    }))
                  }
                  required
                />
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  placeholder="Mật khẩu (>=6 ký tự)"
                  type="password"
                  value={registerForm.password}
                  onChange={(event) =>
                    setRegisterForm((prev) => ({
                      ...prev,
                      password: event.target.value,
                    }))
                  }
                  required
                />
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  placeholder="Số điện thoại (tuỳ chọn)"
                  value={registerForm.phone}
                  onChange={(event) =>
                    setRegisterForm((prev) => ({
                      ...prev,
                      phone: event.target.value,
                    }))
                  }
                />
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  placeholder="Số tài khoản ngân hàng (dành cho người bán)"
                  value={registerForm.bankAccountNumber}
                  onChange={(event) =>
                    setRegisterForm((prev) => ({
                      ...prev,
                      bankAccountNumber: event.target.value,
                    }))
                  }
                />
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  placeholder="Ngân hàng thụ hưởng"
                  value={registerForm.bankName}
                  onChange={(event) =>
                    setRegisterForm((prev) => ({
                      ...prev,
                      bankName: event.target.value,
                    }))
                  }
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                >
                  {authLoading ? "Đang xử lý..." : "Tạo tài khoản"}
                </button>
              </form>

              <form className="space-y-3 rounded-2xl border border-slate-100 p-5" onSubmit={handleLogin}>
                <p className="text-sm font-semibold text-slate-600">Đăng nhập</p>
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  placeholder="Email"
                  type="email"
                  value={loginForm.email}
                  onChange={(event) =>
                    setLoginForm((prev) => ({
                      ...prev,
                      email: event.target.value,
                    }))
                  }
                  required
                />
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  placeholder="Mật khẩu"
                  type="password"
                  value={loginForm.password}
                  onChange={(event) =>
                    setLoginForm((prev) => ({
                      ...prev,
                      password: event.target.value,
                    }))
                  }
                  required
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl border border-indigo-200 px-4 py-2 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-50"
                >
                  {authLoading ? "Đang xử lý..." : "Đăng nhập"}
                </button>
                <p className="text-xs text-slate-500">
                  Chưa có tài khoản ngân hàng? Bạn có thể cập nhật sau trong mục Đăng bán.
                </p>
              </form>
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white p-8 shadow">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold">Danh sách sản phẩm</h2>
              <p className="text-sm text-slate-500">
                Tìm kiếm theo tên sản phẩm hoặc bấm vào từng thẻ để xem thông tin chi tiết.
              </p>
            </div>
            <form className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row" onSubmit={handleSearch}>
              <input
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2"
                placeholder="Nhập tên sản phẩm bạn muốn tìm..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
              >
                Tìm kiếm
              </button>
            </form>
          </div>

          {loadingProducts ? (
            <p className="mt-6 text-sm text-slate-500">Đang tải danh sách sản phẩm...</p>
          ) : (
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {products.map((product) => {
                const isOwnProduct =
                  currentUser && product.seller?.id && product.seller.id === currentUser.userId;
                const primaryImage =
                  product.images?.find((image) => image.primary) ?? product.images?.[0];
                const hasSale = Boolean(product.saleoff && product.saleoff > 0);
                const finalPrice = hasSale
                  ? Math.round(product.price * ((100 - (product.saleoff ?? 0)) / 100))
                  : product.price;

                return (
                  <article
                    key={product.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow"
                  >
                    {primaryImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={primaryImage.url} alt={primaryImage.alt ?? product.name} className="h-48 w-full object-cover" />
                    ) : (
                      <div className="flex h-48 w-full items-center justify-center bg-slate-100 text-sm text-slate-500">
                        Chưa có ảnh
                      </div>
                    )}
                    <div className="flex flex-1 flex-col gap-3 p-5">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                            {product.categories?.[0]?.name ?? "Danh mục khác"}
                          </p>
                          <h3 className="text-lg font-semibold text-slate-900 line-clamp-1">
                            {product.name}
                          </h3>
                        </div>
                        <StatusBadge status={product.status} />
                      </div>
                      <p className="text-sm text-slate-500 line-clamp-2">{product.detail}</p>
                      <div className="text-xs text-slate-500">
                        Người bán: <span className="font-medium text-slate-700">{product.seller?.fullName ?? "Ẩn danh"}</span>
                      </div>
                      <div className="flex flex-wrap items-baseline gap-3">
                        <p className="text-2xl font-semibold text-indigo-600">
                          {formatCurrency(finalPrice)}
                        </p>
                        {hasSale && (
                          <>
                            <span className="text-sm text-slate-400 line-through">
                              {formatCurrency(product.price)}
                            </span>
                            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-500">
                              -{product.saleoff}%
                            </span>
                          </>
                        )}
                      </div>
                      <div className="mt-auto flex flex-wrap gap-3">
                        <Link
                          href={`/products/${product.id}`}
                          className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-center text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                        >
                          Xem chi tiết
                        </Link>
                        <button
                          onClick={() => handleQuickAddToCart(product.id)}
                          disabled={
                            product.status !== "AVAILABLE" ||
                            Boolean(isOwnProduct) ||
                            addingProductId === product.id
                          }
                          className="flex-1 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-40"
                        >
                          {isOwnProduct
                            ? "Sản phẩm của bạn"
                            : addingProductId === product.id
                              ? "Đang thêm..."
                              : "Thêm vào giỏ"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loadingProducts && products.length === 0 && (
            <p className="mt-6 text-sm text-slate-500">Chưa có sản phẩm phù hợp với tìm kiếm của bạn.</p>
          )}
        </section>
      </div>
    </div>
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


