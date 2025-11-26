'use client';

import { User } from "./types";
import { setAuthHeader } from "./api";

const TOKEN_KEY = "reuse-token";
const USER_KEY = "reuse-user";

export function persistAuth(user: User) {
  setAuthHeader(user.token);
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_KEY, user.token);
    localStorage.setItem(
      USER_KEY,
      JSON.stringify({
        userId: user.userId,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        bankAccountNumber: user.bankAccountNumber,
        bankName: user.bankName,
      }),
    );
  }
}

export function loadStoredAuth(): User | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem(TOKEN_KEY);
  const profile = localStorage.getItem(USER_KEY);
  if (!token || !profile) {
    return null;
  }
  try {
    const parsed = JSON.parse(profile) as Omit<User, "token">;
    const user: User = { ...parsed, token };
    setAuthHeader(token);
    return user;
  } catch {
    clearStoredAuth();
    return null;
  }
}

export function clearStoredAuth() {
  setAuthHeader(null);
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}


