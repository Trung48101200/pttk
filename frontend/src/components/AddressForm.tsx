"use client";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { Address, AdministrativeUnit } from "@/lib/types";

type AddressFormProps = {
  address: Address;
  onChange: (address: Address) => void;
  showLabels?: boolean;
};

export default function AddressForm({ address, onChange, showLabels = true }: AddressFormProps) {
  const [provinces, setProvinces] = useState<AdministrativeUnit[]>([]);
  const [districts, setDistricts] = useState<AdministrativeUnit[]>([]);
  const [wards, setWards] = useState<AdministrativeUnit[]>([]);
  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingWards, setLoadingWards] = useState(false);

  useEffect(() => {
    loadProvinces();
  }, []);

  useEffect(() => {
    if (address.cityCode) {
      loadDistricts(address.cityCode);
    } else {
      setDistricts([]);
      setWards([]);
    }
  }, [address.cityCode]);

  useEffect(() => {
    if (address.districtCode) {
      loadWards(address.districtCode);
    } else {
      setWards([]);
    }
  }, [address.districtCode]);

  const loadProvinces = async () => {
    setLoadingProvinces(true);
    try {
      const { data } = await api.get<AdministrativeUnit[]>("/api/address/provinces");
      setProvinces(data);
      if (data.length === 0) {
        console.warn("No provinces found. Data may need to be seeded.");
      }
    } catch (error) {
      console.error("Failed to load provinces", error);
    } finally {
      setLoadingProvinces(false);
    }
  };

  const loadDistricts = async (provinceCode: string) => {
    setLoadingDistricts(true);
    try {
      const { data } = await api.get<AdministrativeUnit[]>(`/api/address/districts?provinceCode=${provinceCode}`);
      setDistricts(data);
      if (data.length === 0) {
        console.warn(`No districts found for province ${provinceCode}. Data may need to be seeded.`);
      }
    } catch (error) {
      console.error("Failed to load districts", error);
      setDistricts([]);
    } finally {
      setLoadingDistricts(false);
    }
  };

  const loadWards = async (districtCode: string) => {
    setLoadingWards(true);
    try {
      const { data } = await api.get<AdministrativeUnit[]>(`/api/address/wards?districtCode=${districtCode}`);
      setWards(data);
    } catch (error) {
      console.error("Failed to load wards", error);
      setWards([]);
    } finally {
      setLoadingWards(false);
    }
  };

  const handleChange = (field: keyof Address, value: string) => {
    const newAddress = { ...address, [field]: value };
    
    // Reset dependent fields when parent changes
    if (field === "cityCode") {
      newAddress.districtCode = undefined;
      newAddress.district = undefined;
      newAddress.wardCode = undefined;
      newAddress.ward = undefined;
      // Set city name from selected province
      const selectedProvince = provinces.find((p) => p.code === value);
      if (selectedProvince) {
        newAddress.city = selectedProvince.name;
      }
    } else if (field === "districtCode") {
      newAddress.wardCode = undefined;
      newAddress.ward = undefined;
      // Set district name from selected district
      const selectedDistrict = districts.find((d) => d.code === value);
      if (selectedDistrict) {
        newAddress.district = selectedDistrict.name;
      }
    } else if (field === "wardCode") {
      // Set ward name from selected ward
      const selectedWard = wards.find((w) => w.code === value);
      if (selectedWard) {
        newAddress.ward = selectedWard.name;
      }
    }
    
    onChange(newAddress);
  };

  return (
    <div className="space-y-3">
      {/* Địa chỉ chi tiết - Text input tự do */}
      <div>
        {showLabels && <label className="mb-1 block text-sm font-medium text-slate-700">Địa chỉ chi tiết</label>}
        <input
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          placeholder="Số nhà, tên đường, ngõ, ngách..."
          value={address.street ?? ""}
          onChange={(e) => handleChange("street", e.target.value)}
          required
        />
        <p className="mt-1 text-xs text-slate-500">Ví dụ: 123 Nguyễn Văn Linh, Ngõ 5</p>
      </div>

      {/* Tỉnh/Thành phố - Dropdown */}
      <div>
        {showLabels && <label className="mb-1 block text-sm font-medium text-slate-700">Tỉnh/Thành phố *</label>}
        <select
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          value={address.cityCode ?? ""}
          onChange={(e) => handleChange("cityCode", e.target.value)}
          required
          disabled={loadingProvinces}
        >
          <option value="">-- Chọn Tỉnh/Thành phố --</option>
          {provinces.map((province) => (
            <option key={province.code} value={province.code}>
              {province.name}
            </option>
          ))}
        </select>
      </div>

      {/* Quận/Huyện - Dropdown */}
      <div>
        {showLabels && <label className="mb-1 block text-sm font-medium text-slate-700">Quận/Huyện *</label>}
        <select
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          value={address.districtCode ?? ""}
          onChange={(e) => handleChange("districtCode", e.target.value)}
          required
          disabled={!address.cityCode || loadingDistricts}
        >
          <option value="">-- Chọn Quận/Huyện --</option>
          {districts.map((district) => (
            <option key={district.code} value={district.code}>
              {district.name}
            </option>
          ))}
        </select>
        {!address.cityCode && (
          <p className="mt-1 text-xs text-slate-500">Vui lòng chọn Tỉnh/Thành phố trước</p>
        )}
        {address.cityCode && districts.length === 0 && !loadingDistricts && (
          <p className="mt-1 text-xs text-amber-600">
            Chưa có dữ liệu quận/huyện cho tỉnh này. Vui lòng liên hệ admin để cập nhật dữ liệu.
          </p>
        )}
      </div>

      {/* Phường/Xã - Dropdown */}
      <div>
        {showLabels && <label className="mb-1 block text-sm font-medium text-slate-700">Phường/Xã *</label>}
        <select
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          value={address.wardCode ?? ""}
          onChange={(e) => handleChange("wardCode", e.target.value)}
          required
          disabled={!address.districtCode || loadingWards}
        >
          <option value="">-- Chọn Phường/Xã --</option>
          {wards.map((ward) => (
            <option key={ward.code} value={ward.code}>
              {ward.name}
            </option>
          ))}
        </select>
        {!address.districtCode && (
          <p className="mt-1 text-xs text-slate-500">Vui lòng chọn Quận/Huyện trước</p>
        )}
        {address.districtCode && wards.length === 0 && !loadingWards && (
          <p className="mt-1 text-xs text-amber-600">
            Chưa có dữ liệu phường/xã cho quận/huyện này. Vui lòng liên hệ admin để cập nhật dữ liệu.
          </p>
        )}
      </div>
    </div>
  );
}

