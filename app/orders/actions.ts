"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { rememberedOrderIds, rememberOrder } from "@/lib/order-access";
import { allowOrderLookup } from "@/lib/order-lookup-limit";
import { findLatestOrder } from "@/lib/order-store";
import { normalizeOrderPhone, type OrderStatus } from "@/lib/orders";

type LookupState = { error?: string; order?: { status: OrderStatus; receiptId?: string } | null };

export async function rememberReceipt(id: string) {
  await rememberOrder(id);
  redirect("/orders");
}

export async function checkOrder(_: LookupState, data: FormData): Promise<LookupState> {
  const rawPhone = data.get("phone");
  const phone = typeof rawPhone === "string" && rawPhone.length <= 24 ? normalizeOrderPhone(rawPhone) : "";
  if (!/^\d{8}$/.test(phone)) return { error: "Монголын 8 оронтой утасны дугаар оруулна уу." };
  if (!await allowOrderLookup(await headers())) {
    return { error: "Хэт олон удаа оролдлоо. Түр хүлээгээд дахин шалгана уу." };
  }

  const order = await findLatestOrder(phone);
  if (!order) return { order: null };
  const receiptId = (await rememberedOrderIds()).includes(order.id) ? order.id : undefined;
  return { order: { status: order.status, receiptId } };
}
