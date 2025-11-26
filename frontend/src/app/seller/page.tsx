"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { Product, ProductImage, PurchaseRequest, User } from "@/lib/types";
import { notify } from "@/lib/notify";
import { loadStoredAuth } from "@/lib/auth";

const initialEditForm = {
  name: "",
  quantity: "1",
  price: "",
  saleoff: "0",
  state: "",
  detail: "",
  note: "",
  categoryCodes: [] as string[],
};

const STATUS_TEXT: Record<Product["status"], string> = {
  AVAILABLE: "Có sẵn",
  PENDING_CONFIRMATION: "Chờ người mua",
  SOLD: "Đã bán",
};

export default function SellerDashboard() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [updatingProductId, setUpdatingProductId] = useState<number | null>(null);
  const [updatingRequestId, setUpdatingRequestId] = useState<number | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState(initialEditForm);
  const [editImages, setEditImages] = useState<ProductImage[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    const stored = loadStoredAuth();
    if (stored) {
      setCurrentUser(stored);
      fetchProducts();
      fetchRequests();
    } else {
      setLoadingProducts(false);
      setLoadingRequests(false);
    }
  }, []);

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const { data } = await api.get<Product[]>("/api/products/mine");
      setProducts(data);
    } catch (error) {
      notify(getErrorMessage(error, "Không thể tải sản phẩm"), "error");
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchRequests = async () => {
    setLoadingRequests(true);
    try {
      const { data } = await api.get<PurchaseRequest[]>("/api/purchases/seller");
      setRequests(data);
    } catch (error) {
      notify(getErrorMessage(error, "Không thể tải yêu cầu mua hàng"), "error");
    } finally {
      setLoadingRequests(false);
    }
  };

  const handleProductStatusChange = async (productId: number, status: Product["status"]) => {
    setUpdatingProductId(productId);
    try {
      await api.patch(`/api/products/${productId}/status`, { status });
      notify("Đã cập nhật trạng thái sản phẩm", "success");
      await fetchProducts();
    } catch (error) {
      notify(getErrorMessage(error, "Không thể cập nhật trạng thái"), "error");
    } finally {
      setUpdatingProductId(null);
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!confirm("Bạn chắc chắn muốn xóa sản phẩm này?")) return;
    try {
      await api.delete(`/api/products/${productId}`);
      notify("Đã xoá sản phẩm", "success");
      await fetchProducts();
    } catch (error) {
      notify(getErrorMessage(error, "Không thể xoá sản phẩm"), "error");
    }
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setEditForm({
      name: product.name,
      quantity: product.quantity.toString(),
      price: product.price.toString(),
      saleoff: (product.saleoff ?? 0).toString(),
      state: product.state,
      detail: product.detail,
      note: product.note ?? "",
      categoryCodes: product.categories?.map((category) => category.code) ?? [],
    });
    setEditImages(product.images ?? []);
  };

  const handleEditImageUpload = (files: FileList | null) => {
    if (!files) return;
    const uploads = Array.from(files).slice(0, 6);
    uploads.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = () => {
        setEditImages((prev) => {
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

  const setEditPrimary = (index: number) => {
    setEditImages((prev) =>
      prev.map((image, idx) => ({
        ...image,
        primary: idx === index,
      })),
    );
  };

  const removeEditImage = (index: number) => {
    setEditImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdateProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingProduct) return;
    if (editImages.length === 0) {
      notify("Vui lòng tải lên ít nhất một hình ảnh", "error");
      return;
    }
    setSavingEdit(true);
    try {
      await api.put(`/api/products/${editingProduct.id}`, {
        name: editForm.name,
        quantity: Number(editForm.quantity),
        price: Number(editForm.price),
        saleoff: Number(editForm.saleoff) || 0,
        state: editForm.state,
        detail: editForm.detail,
        note: editForm.note || undefined,
        categoryCodes: editForm.categoryCodes,
        images: editImages.map((image, index) => ({
          url: image.url,
          alt: image.alt,
          primary: index === 0 ? true : Boolean(image.primary),
        })),
      });
      notify("Đã cập nhật sản phẩm", "success");
      setEditingProduct(null);
      await fetchProducts();
    } catch (error) {
      notify(getErrorMessage(error, "Không thể cập nhật sản phẩm"), "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handlePurchaseStatusChange = async (
    purchaseId: number,
    status: PurchaseRequest["status"],
  ) => {
    setUpdatingRequestId(purchaseId);
    try {
      await api.patch(`/api/purchases/${purchaseId}/status`, { status });
      notify("Đã cập nhật trạng thái yêu cầu", "success");
      await fetchRequests();
      await fetchProducts(); // cập nhật trạng thái sản phẩm liên quan
    } catch (error) {
      notify(getErrorMessage(error, "Không thể cập nhật yêu cầu"), "error");
    } finally {
      setUpdatingRequestId(null);
    }
  };

  if (!currentUser) {
    return (
      <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center gap-6 px-4 text-center">
        <h1 className="text-3xl font-semibold text-slate-900">Đăng nhập để quản lý sản phẩm</h1>
        <p className="text-slate-500">
          Bạn cần đăng nhập để xem danh sách sản phẩm đã đăng và xử lý các yêu cầu mua hàng.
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
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="rounded-3xl bg-white p-8 shadow">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Seller Center</p>
          <h1 className="mt-2 text-3xl font-semibold">Xin chào, {currentUser.fullName}</h1>
          <p className="mt-2 text-slate-500">
            Quản lý các tin rao bán, cập nhật trạng thái và xử lý yêu cầu mua từ người dùng.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/sell"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
            >
              Đăng sản phẩm mới
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white"
            >
              ← Quay về trang chính
            </Link>
          </div>
        </header>

        <section className="rounded-3xl bg-white p-8 shadow">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Sản phẩm đã đăng</h2>
            <button
              onClick={fetchProducts}
              className="rounded-xl border border-slate-200 px-3 py-1 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              Làm mới
            </button>
          </div>
          {loadingProducts ? (
            <p className="mt-6 text-sm text-slate-500">Đang tải dữ liệu...</p>
          ) : products.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              Bạn chưa có sản phẩm nào. Hãy đăng sản phẩm tại mục &quot;Đăng sản phẩm mới&quot;.
            </p>
          ) : (
            <div className="mt-6 space-y-4">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div>
                    <p className="text-lg font-semibold">{product.name}</p>
                    <p className="text-sm text-slate-500">
                      {product.quantity} sản phẩm • {formatCurrency(product.price)}
                    </p>
                    <p className="text-sm text-slate-500">Tình trạng: {product.state}</p>
                    <p className="text-sm text-slate-500">
                      Trạng thái hiện tại:{" "}
                      <span className="font-medium text-slate-900">{STATUS_TEXT[product.status]}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <select
                      value={product.status}
                      onChange={(event) =>
                        handleProductStatusChange(product.id, event.target.value as Product["status"])
                      }
                      disabled={updatingProductId === product.id}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <option value="AVAILABLE">Có sẵn</option>
                      <option value="PENDING_CONFIRMATION">Chờ người mua</option>
                      <option value="SOLD">Đã bán</option>
                    </select>
                    <button
                      onClick={() => openEditModal(product)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                    >
                      Sửa
                    </button>
                    <button
                      onClick={() => handleDeleteProduct(product.id)}
                      className="rounded-xl border border-rose-200 px-4 py-2 text-sm text-rose-600 transition hover:bg-rose-50"
                    >
                      Xoá
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white p-8 shadow">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Yêu cầu mua hàng</h2>
            <button
              onClick={fetchRequests}
              className="rounded-xl border border-slate-200 px-3 py-1 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              Làm mới
            </button>
          </div>
          {loadingRequests ? (
            <p className="mt-6 text-sm text-slate-500">Đang tải dữ liệu...</p>
          ) : requests.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">Chưa có yêu cầu nào.</p>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="pb-3">Mã yêu cầu</th>
                    <th className="pb-3">Sản phẩm</th>
                    <th className="pb-3">Người mua</th>
                    <th className="pb-3">Trạng thái</th>
                    <th className="pb-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((request) => (
                    <tr key={request.id}>
                      <td className="py-3 font-mono text-xs text-slate-500">
                        #{request.id.toString().padStart(4, "0")}
                      </td>
                      <td className="py-3">
                        <p className="font-medium">
                          {products.find((product) => product.id === request.productId)?.name ?? request.productId}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(request.requestedAt).toLocaleString("vi-VN")}
                        </p>
                      </td>
                      <td className="py-3">
                        <p className="font-medium">{request.buyerName}</p>
                        <p className="text-xs text-slate-500">{request.buyerEmail}</p>
                      </td>
                      <td className="py-3">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                          {request.status === "WAITING_SELLER"
                            ? "Chờ xử lý"
                            : request.status === "ACCEPTED"
                              ? "Đã chấp nhận"
                              : "Đã từ chối"}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => handlePurchaseStatusChange(request.id, "ACCEPTED")}
                            disabled={updatingRequestId === request.id || request.status === "ACCEPTED"}
                            className="rounded-xl border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40"
                          >
                            Chấp nhận
                          </button>
                          <button
                            onClick={() => handlePurchaseStatusChange(request.id, "REJECTED")}
                            disabled={updatingRequestId === request.id || request.status === "REJECTED"}
                            className="rounded-xl border border-rose-200 px-3 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-40"
                          >
                            Từ chối
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold">Sửa sản phẩm: {editingProduct.name}</h3>
              <button
                onClick={() => setEditingProduct(null)}
                className="text-sm text-slate-500 hover:underline"
              >
                Đóng
              </button>
            </div>
            <form className="mt-6 space-y-4" onSubmit={handleUpdateProduct}>
              <div className="grid gap-4 md:grid-cols-2">
                <input
                  className="rounded-xl border border-slate-200 px-4 py-3"
                  placeholder="Tên sản phẩm"
                  value={editForm.name}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, name: event.target.value }))}
                  required
                />
                <input
                  className="rounded-xl border border-slate-200 px-4 py-3"
                  placeholder="Tình trạng"
                  value={editForm.state}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, state: event.target.value }))}
                  required
                />
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <input
                  type="number"
                  min="0"
                  className="rounded-xl border border-slate-200 px-4 py-3"
                  placeholder="Giá bán"
                  value={editForm.price}
                  onChange={(event) => setEditForm((prev) => ({ ...prev, price: event.target.value }))}
                  required
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="rounded-xl border border-slate-200 px-4 py-3"
                  placeholder="Giảm giá (%)"
                  value={editForm.saleoff}
                  onChange={(event) =>
                    setEditForm((prev) => ({ ...prev, saleoff: event.target.value }))
                  }
                />
                <input
                  type="number"
                  min="1"
                  className="rounded-xl border border-slate-200 px-4 py-3"
                  placeholder="Số lượng"
                  value={editForm.quantity}
                  onChange={(event) =>
                    setEditForm((prev) => ({ ...prev, quantity: event.target.value }))
                  }
                  required
                />
              </div>
              <textarea
                className="w-full rounded-xl border border-slate-200 px-4 py-3"
                rows={4}
                placeholder="Mô tả chi tiết"
                value={editForm.detail}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, detail: event.target.value }))
                }
                required
              />
              <textarea
                className="w-full rounded-xl border border-slate-200 px-4 py-3"
                rows={2}
                placeholder="Ghi chú"
                value={editForm.note}
                onChange={(event) => setEditForm((prev) => ({ ...prev, note: event.target.value }))}
              />
              <div>
                <p className="text-sm font-medium text-slate-600">Danh mục</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(editingProduct.categories ?? []).map((category) => {
                    const selected = editForm.categoryCodes.includes(category.code);
                    return (
                      <button
                        key={category.code}
                        type="button"
                        onClick={() =>
                          setEditForm((prev) => ({
                            ...prev,
                            categoryCodes: selected
                              ? prev.categoryCodes.filter((item) => item !== category.code)
                              : [...prev.categoryCodes, category.code],
                          }))
                        }
                        className={`rounded-full border px-3 py-1 text-xs transition ${selected ? "border-indigo-500 bg-indigo-50 text-indigo-600" : "border-slate-200 text-slate-600"}`}
                      >
                        {category.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600">Hình ảnh</p>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="mt-2 w-full rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm"
                  onChange={(event) => handleEditImageUpload(event.target.files)}
                />
                {editImages.length > 0 && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    {editImages.map((image, index) => (
                      <div key={`${image.url}-${index}`} className="rounded-2xl border border-slate-200 p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={image.url} alt={image.alt ?? `Ảnh ${index + 1}`} className="h-28 w-full rounded-xl object-cover" />
                        <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                          <label className="flex items-center gap-1">
                            <input
                              type="radio"
                              name="edit-primary"
                              checked={image.primary || (index === 0 && !editImages.some((img) => img.primary))}
                              onChange={() => setEditPrimary(index)}
                            />
                            Ảnh chính
                          </label>
                          <button
                            type="button"
                            onClick={() => removeEditImage(index)}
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
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600 transition hover:bg-slate-50"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-indigo-600 px-6 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                >
                  {savingEdit ? "Đang lưu..." : "Cập nhật sản phẩm"}
                </button>
              </div>
            </form>
          </div>
        </div>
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


