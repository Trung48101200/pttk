"use client";

import { FormEvent, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { Address, Product, UserProfile } from "@/lib/types";
import { notify } from "@/lib/notify";
import AddressForm from "./AddressForm";

type ShippingInfoDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  userProfile: UserProfile | null;
  onConfirm: () => void;
  onUpdateAddress: () => Promise<void>;
};


export default function ShippingInfoDialog({
  isOpen,
  onClose,
  product,
  userProfile,
  onConfirm,
  onUpdateAddress,
}: ShippingInfoDialogProps) {
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [shippingFee, setShippingFee] = useState<number | null>(null);
  const [calculatingDistance, setCalculatingDistance] = useState(false);
  const [distanceError, setDistanceError] = useState<string | null>(null);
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

  useEffect(() => {
    if (isOpen && userProfile?.address) {
      setAddressForm(userProfile.address);
    }
    if (isOpen) {
      calculateDistance();
    } else {
      setDistanceKm(null);
      setShippingFee(null);
      setDistanceError(null);
    }
  }, [isOpen, userProfile, product]);

  const calculateDistance = async () => {
    if (!userProfile?.address || !product.seller?.address) {
      setDistanceError("Vui lòng cập nhật địa chỉ đầy đủ");
      return;
    }
    setCalculatingDistance(true);
    setDistanceError(null);
    try {
      const { data } = await api.post<{ distanceKm: number | null; shippingFee: number | null; errorMessage: string | null }>(
        "/api/payments/distance",
        { productId: product.id }
      );
      if (data.errorMessage) {
        setDistanceError(data.errorMessage);
      } else {
        setDistanceKm(data.distanceKm);
        setShippingFee(data.shippingFee);
      }
    } catch (error) {
      setDistanceError(getErrorMessage(error, "Không thể tính khoảng cách"));
    } finally {
      setCalculatingDistance(false);
    }
  };

  if (!isOpen) return null;

  const hasSale = Boolean(product.saleoff && product.saleoff > 0);
  const productPrice = hasSale
    ? Math.round(product.price * ((100 - (product.saleoff ?? 0)) / 100))
    : product.price;
  const finalShippingFee = shippingFee ?? 0;
  const totalAmount = productPrice + finalShippingFee;

  const handleUpdateAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUpdatingAddress(true);
    try {
      await api.put("/api/users/me/address", addressForm);
      await onUpdateAddress();
      setShowAddressForm(false);
      notify("Đã cập nhật địa chỉ thành công", "success");
    } catch (error) {
      notify(getErrorMessage(error, "Không thể cập nhật địa chỉ"), "error");
    } finally {
      setUpdatingAddress(false);
    }
  };

  const handleConfirm = () => {
    if (!distanceKm || distanceKm <= 0) {
      notify("Không thể tính khoảng cách giao hàng", "error");
      return;
    }
    if (!userProfile?.address) {
      notify("Vui lòng cập nhật địa chỉ giao hàng", "error");
      return;
    }
    onConfirm();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-xl">
        <h2 className="text-2xl font-semibold">Thông tin đơn hàng</h2>

        <div className="mt-6 space-y-6">
          {/* Product Info */}
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-700">Sản phẩm</p>
            <p className="mt-1 text-lg font-semibold">{product.name}</p>
            <div className="mt-2 flex items-baseline gap-3">
              <p className="text-xl font-semibold text-indigo-600">{formatCurrency(productPrice)}</p>
              {hasSale && (
                <>
                  <span className="text-sm text-slate-400 line-through">{formatCurrency(product.price)}</span>
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-500">
                    -{product.saleoff}%
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Shipping Address */}
          <div className="rounded-2xl border border-slate-100 bg-white p-4">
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
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                {showAddressForm ? "Ẩn" : userProfile?.address ? "Sửa" : "Thêm"}
              </button>
            </div>
            {showAddressForm && (
              <form onSubmit={handleUpdateAddress} className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                <AddressForm address={addressForm} onChange={setAddressForm} showLabels={false} />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={updatingAddress}
                    className="flex-1 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
                  >
                    {updatingAddress ? "Đang lưu..." : "Lưu"}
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

          {/* Distance Info */}
          <div className="rounded-2xl border border-slate-100 bg-white p-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">Khoảng cách giao hàng</label>
              <button
                onClick={calculateDistance}
                disabled={calculatingDistance}
                className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                {calculatingDistance ? "Đang tính..." : "Tính lại"}
              </button>
            </div>
            {calculatingDistance ? (
              <p className="mt-2 text-sm text-slate-500">Đang tính khoảng cách từ Google Maps...</p>
            ) : distanceError ? (
              <p className="mt-2 text-sm text-amber-600">{distanceError}</p>
            ) : distanceKm !== null ? (
              <div className="mt-2 space-y-1">
                <p className="text-sm text-slate-600">
                  Khoảng cách: <span className="font-semibold text-indigo-600">{distanceKm.toFixed(2)} km</span>
                </p>
                <p className="text-sm text-slate-600">
                  Phí ship: <span className="font-semibold text-indigo-600">{formatCurrency(finalShippingFee)}</span>
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Nhấn "Tính lại" để tính khoảng cách</p>
            )}
          </div>

          {/* Total */}
          <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50 p-4">
            <div className="flex items-center justify-between">
              <p className="text-lg font-semibold text-slate-700">Tổng đơn hàng</p>
              <p className="text-2xl font-bold text-indigo-600">{formatCurrency(totalAmount)}</p>
            </div>
            {distanceKm !== null && distanceKm > 0 && (
              <div className="mt-2 space-y-1 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span>Giá sản phẩm:</span>
                  <span>{formatCurrency(productPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Phí ship:</span>
                  <span>{formatCurrency(finalShippingFee)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              onClick={handleConfirm}
              disabled={!distanceKm || distanceKm <= 0 || !userProfile?.address || calculatingDistance}
              className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              Tạo mã thanh toán
            </button>
          </div>
        </div>
      </div>
    </div>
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

