"use client";

export type AdminToastPayload = {
  id?: string;
  message: string;
  type?: "ok" | "err";
};

export const ADMIN_TOAST_EVENT = "venom:admin-toast";

export function showAdminToast(message: string, type: "ok" | "err" = "ok"): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<AdminToastPayload>(ADMIN_TOAST_EVENT, {
      detail: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        message,
        type,
      },
    })
  );
}
