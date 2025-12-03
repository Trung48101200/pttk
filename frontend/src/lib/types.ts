export type Address = {
  street?: string;
  ward?: string;
  wardCode?: string;
  district?: string;
  districtCode?: string;
  city?: string;
  cityCode?: string;
  province?: string;
  postalCode?: string;
  country?: string;
};

export type AdministrativeUnit = {
  code: string;
  name: string;
  type: string;
};

export type UserProfile = {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  imageUrl?: string;
  address?: Address;
  bankAccountNumber?: string;
  bankName?: string;
};

export type Category = {
  code: string;
  name: string;
};

export type ProductImage = {
  url: string;
  alt?: string;
  primary?: boolean;
};

export type Product = {
  id: number;
  seller?: UserProfile | null;
  name: string;
  quantity: number;
  price: number;
  saleoff?: number | null;
  state: string;
  detail: string;
  note?: string;
  categories: Category[];
  status: "AVAILABLE" | "PENDING_CONFIRMATION" | "SOLD";
  images: ProductImage[];
  createdAt?: string;
};

export type PaymentSession = {
  sessionId: string;
  productId: number;
  buyerName: string;
  buyerEmail?: string;
  amount: number;
  shippingFee?: number | null;
  distanceKm?: number | null;
  status: "PENDING" | "PAID";
  qrContent: string;
  createdAt: string;
};

export type PurchaseRequest = {
  id: number;
  productId: number;
  buyerName: string;
  buyerEmail: string;
  message?: string;
  status: "WAITING_SELLER" | "ACCEPTED" | "REJECTED";
  paymentSessionId: string;
  requestedAt: string;
};

export type User = {
  userId: number;
  fullName: string;
  email: string;
  token: string;
  phone?: string;
  bankAccountNumber?: string;
  bankName?: string;
};

export type CartItem = {
  id: number;
  productId: number;
  quantity: number;
  addedAt: string;
  product: Product;
};

