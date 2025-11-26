"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { Category, ProductImage, User, UserProfile } from "@/lib/types";
import { notify } from "@/lib/notify";
import { loadStoredAuth, persistAuth } from "@/lib/auth";

type BankForm = {
  bankAccountNumber: string;
  bankName: string;
  phone: string;
};

const initialProductForm = {
  name: "",
  quantity: "1",
  price: "",
  saleoff: "0",
  state: "",
  detail: "",
  note: "",
  categoryCodes: [] as string[],
};

export default function SellPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [bankForm, setBankForm] = useState<BankForm>({
    bankAccountNumber: "",
    bankName: "",
    phone: "",
  });
  const [productForm, setProductForm] = useState(initialProductForm);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingBank, setSavingBank] = useState(false);
  const [creatingProduct, setCreatingProduct] = useState(false);

  useEffect(() => {
    const stored = loadStoredAuth();
    if (stored) {
      setCurrentUser(stored);
      fetchProfile();
      fetchCategories();
    } else {
      setLoadingProfile(false);
    }
  }, []);

  const fetchProfile = async () => {
    setLoadingProfile(true);
    try {
      const { data } = await api.get<UserProfile>("/api/users/me");
      setProfile(data);
      setBankForm({
        bankAccountNumber: data.bankAccountNumber ?? "",
        bankName: data.bankName ?? "",
        phone: data.phone ?? "",
      });
    } catch (error) {
      notify(getErrorMessage(error, "Không tải được thông tin người dùng"), "error");
    } finally {
      setLoadingProfile(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data } = await api.get<Category[]>("/api/products/categories");
      setCategories(data);
    } catch (error) {
      notify(getErrorMessage(error, "Không tải được danh mục"), "error");
    }
  };

  const handleBankSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingBank(true);
    try {
      const { data } = await api.put<User>("/api/users/me/bank", {
        bankAccountNumber: bankForm.bankAccountNumber,
        bankName: bankForm.bankName,
        phone: bankForm.phone,
      });
      persistAuth(data);
      setCurrentUser(data);
      await fetchProfile();
      notify("Đã cập nhật tài khoản ngân hàng", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Không thể cập nhật"), "error");
    } finally {
      setSavingBank(false);
    }
  };

  const handleImageUpload = (files: FileList | null) => {
    if (!files) return;
    const uploads = Array.from(files).slice(0, 6);
    uploads.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = () => {
        setImages((prev) => {
          const next = [
            ...prev,
            {
              url: reader.result as string,
              alt: file.name,
              primary: prev.length === 0 && index === 0,
            },
          ];
          return next.slice(0, 6);
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const toggleCategory = (code: string) => {
    setProductForm((prev) => {
      const exists = prev.categoryCodes.includes(code);
      return {
        ...prev,
        categoryCodes: exists
          ? prev.categoryCodes.filter((item) => item !== code)
          : [...prev.categoryCodes, code],
      };
    });
  };

  const setPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, idx) => ({
        ...img,
        primary: idx === index,
      })),
    );
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCreateProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile?.bankAccountNumber || !profile.bankName) {
      notify("Vui lòng hoàn tất thông tin ngân hàng trước khi đăng bán", "error");
      return;
    }
    if (images.length === 0) {
      notify("Vui lòng tải lên ít nhất một hình ảnh", "error");
      return;
    }
    setCreatingProduct(true);
    try {
      await api.post("/api/products", {
        name: productForm.name,
        quantity: Number(productForm.quantity),
        price: Number(productForm.price),
        saleoff: Number(productForm.saleoff) || 0,
        state: productForm.state,
        detail: productForm.detail,
        note: productForm.note || undefined,
        categoryCodes: productForm.categoryCodes,
        images: images.map((image, index) => ({
          url: image.url,
          alt: image.alt,
          primary: index === 0 ? true : Boolean(image.primary),
        })),
      });
      setProductForm(initialProductForm);
      setImages([]);
      notify("Đăng sản phẩm thành công! Vào mục quản lý để xem chi tiết.", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Không thể đăng sản phẩm"), "error");
    } finally {
      setCreatingProduct(false);
    }
  };

  if (!currentUser) {
    return (
      <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center gap-6 px-4 text-center">
        <h1 className="text-3xl font-semibold text-slate-900">Đăng nhập để tiếp tục</h1>
        <p className="text-slate-500">
          Bạn cần đăng nhập để cập nhật tài khoản ngân hàng và đăng sản phẩm mới.
        </p>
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
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 text-slate-900">
      <div className="rounded-3xl bg-gradient-to-r from-indigo-600 to-purple-500 p-8 text-white shadow">
        <p className="text-sm uppercase tracking-[0.3em]">Sell Center</p>
        <h1 className="mt-2 text-3xl font-semibold">Cập nhật ngân hàng & đăng sản phẩm</h1>
        <p className="mt-3 max-w-2xl text-white/80">
          Người bán phải khai báo số tài khoản và ngân hàng thụ hưởng trước khi đăng tin. Hệ thống sẽ sử dụng thông tin này khi xử lý giao dịch VNPay.
        </p>
      </div>

      <section className="rounded-3xl bg-white p-8 shadow">
        <h2 className="text-2xl font-semibold">1. Thông tin tài khoản ngân hàng</h2>
        {loadingProfile ? (
          <p className="mt-4 text-sm text-slate-500">Đang tải thông tin...</p>
        ) : (
          <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={handleBankSubmit}>
            <div className="md:col-span-1">
              <label className="text-sm font-medium text-slate-600">Số tài khoản *</label>
              <input
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                placeholder="Ví dụ: 0123456789"
                value={bankForm.bankAccountNumber}
                onChange={(event) =>
                  setBankForm((prev) => ({
                    ...prev,
                    bankAccountNumber: event.target.value,
                  }))
                }
                required
              />
            </div>
            <div className="md:col-span-1">
              <label className="text-sm font-medium text-slate-600">Ngân hàng thụ hưởng *</label>
              <input
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                placeholder="Ví dụ: Vietcombank"
                value={bankForm.bankName}
                onChange={(event) =>
                  setBankForm((prev) => ({
                    ...prev,
                    bankName: event.target.value,
                  }))
                }
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-slate-600">Số điện thoại liên hệ</label>
              <input
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                placeholder="Để người mua liên hệ nhanh"
                value={bankForm.phone}
                onChange={(event) =>
                  setBankForm((prev) => ({
                    ...prev,
                    phone: event.target.value,
                  }))
                }
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={savingBank}
                className="w-full rounded-xl bg-indigo-600 px-6 py-3 font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                {savingBank ? "Đang lưu..." : "Lưu thông tin ngân hàng"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-3xl bg-white p-8 shadow">
        <h2 className="text-2xl font-semibold">2. Đăng sản phẩm mới</h2>
        {!profile?.bankAccountNumber || !profile.bankName ? (
          <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
            Vui lòng hoàn tất thông tin ngân hàng trước khi đăng sản phẩm.
          </p>
        ) : (
          <form className="mt-6 space-y-6" onSubmit={handleCreateProduct}>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-slate-600">Tên sản phẩm *</label>
                <input
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                  value={productForm.name}
                  onChange={(event) =>
                    setProductForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600">Tình trạng *</label>
                <input
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                  placeholder="Nhập tình trạng (Ví dụ: LIKE_NEW)"
                  value={productForm.state}
                  onChange={(event) =>
                    setProductForm((prev) => ({ ...prev, state: event.target.value }))
                  }
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="text-sm font-medium text-slate-600">Giá bán (VND) *</label>
                <input
                  type="number"
                  min="0"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                  value={productForm.price}
                  onChange={(event) =>
                    setProductForm((prev) => ({ ...prev, price: event.target.value }))
                  }
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600">Giảm giá (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                  value={productForm.saleoff}
                  onChange={(event) =>
                    setProductForm((prev) => ({ ...prev, saleoff: event.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600">Số lượng *</label>
                <input
                  type="number"
                  min="1"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                  value={productForm.quantity}
                  onChange={(event) =>
                    setProductForm((prev) => ({ ...prev, quantity: event.target.value }))
                  }
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-600">Mô tả chi tiết *</label>
              <textarea
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                rows={4}
                value={productForm.detail}
                onChange={(event) =>
                  setProductForm((prev) => ({ ...prev, detail: event.target.value }))
                }
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-600">Ghi chú cho người mua</label>
              <textarea
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"
                rows={2}
                value={productForm.note}
                onChange={(event) =>
                  setProductForm((prev) => ({ ...prev, note: event.target.value }))
                }
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-600">Danh mục *</label>
              <div className="mt-3 flex flex-wrap gap-3">
                {categories.map((category) => {
                  const selected = productForm.categoryCodes.includes(category.code);
                  return (
                    <button
                      key={category.code}
                      type="button"
                      onClick={() => toggleCategory(category.code)}
                      className={`rounded-full border px-4 py-1 text-sm transition ${selected ? "border-indigo-500 bg-indigo-50 text-indigo-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                    >
                      {category.name}
                    </button>
                  );
                })}
              </div>
              {productForm.categoryCodes.length === 0 && (
                <p className="mt-2 text-xs text-rose-500">Chọn ít nhất một danh mục.</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-slate-600">Hình ảnh sản phẩm *</label>
              <input
                type="file"
                accept="image/*"
                multiple
                className="mt-2 w-full rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm"
                onChange={(event) => handleImageUpload(event.target.files)}
              />
              <p className="mt-2 text-xs text-slate-500">Tối đa 6 hình ảnh, ưu tiên hình ảnh rõ nét.</p>
              {images.length > 0 && (
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  {images.map((image, index) => (
                    <div key={`${image.url}-${index}`} className="relative rounded-2xl border border-slate-200 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.url} alt={image.alt ?? `Ảnh ${index + 1}`} className="h-32 w-full rounded-xl object-cover" />
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <label className="flex items-center gap-1">
                          <input
                            type="radio"
                            name="primary-image"
                            checked={image.primary || (index === 0 && !images.some((img) => img.primary))}
                            onChange={() => setPrimaryImage(index)}
                          />
                          Ảnh chính
                        </label>
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="text-rose-500 hover:underline"
                        >
                          Xoá
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={
                creatingProduct ||
                !profile?.bankAccountNumber ||
                !profile?.bankName ||
                productForm.categoryCodes.length === 0 ||
                images.length === 0
              }
              className="w-full rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white transition hover:bg-purple-500 disabled:opacity-40"
            >
              {creatingProduct ? "Đang đăng..." : "Đăng sản phẩm lên chợ"}
            </button>
          </form>
        )}
      </section>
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
