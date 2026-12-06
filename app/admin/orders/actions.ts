"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { confirmOrder, getOrder, updateOrder } from "@/lib/order-store";
import type { Order, OrderStatus } from "@/lib/orders";
import { cancelQPayInvoice } from "@/lib/qpay";
import { reconcileQPayOrder, refreshOrderPages } from "@/lib/qpay-orders";

const confirmationErrors = {
  "missing-order": "Захиалга олдсонгүй.",
  changed: "Захиалгын төлөв өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.",
  unavailable: "Энэ захиалгыг баталгаажуулах боломжгүй байна.",
  "missing-door": "Захиалсан хаалга каталогоос устсан байна.",
  "missing-stock": "Энэ хаалганы нөөцийн тоог барааны бүртгэлд оруулна уу.",
  "insufficient-stock": "Захиалсан тоо ширхэгт хүрэлцэх нөөц алга.",
};

export async function advanceOrder(id: string, expected: OrderStatus, _: string, form: FormData) {
  if (!await isAdmin()) redirect("/admin");
  const operation = form.get("operation");
  if (operation === "confirm") {
    const result = await confirmOrder(id, expected);
    if (typeof result === "string") return confirmationErrors[result];

    refreshOrderPages(id);
    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath(`/doors/${result.doorId}`);
    redirect(`/admin/orders/${id}?updated=1`);
  }

  const order = await getOrder(id);
  if (!order) return "Захиалга олдсонгүй.";
  if (order.status !== expected) return "Захиалгын төлөв өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.";

  let next: Order;
  if (operation === "check-qpay" && order.status === "awaiting_payment" && order.payment?.method === "qpay") {
    try {
      if (!await reconcileQPayOrder(order)) return "QPay нэхэмжлэхийн төлбөрийг хараахан баталгаажуулаагүй байна.";
    } catch {
      return "QPay төлбөрийг одоогоор шалгаж чадсангүй.";
    }
    redirect(`/admin/orders/${id}?updated=1`);
  } else if (operation === "complete" && (order.status === "confirmed" || order.status === "paid")) {
    next = { ...order, status: "completed" };
  } else if (operation === "cancel" && (order.status === "new" || order.status === "awaiting_payment")) {
    if (order.payment?.method === "qpay") {
      if (!order.payment.invoice) return "Эхлээд QPay нэхэмжлэхийн төлөвийг шалгана уу.";
      let paid: boolean;
      try {
        paid = await reconcileQPayOrder(order);
        if (!paid) await cancelQPayInvoice(order.payment.invoice.id);
      } catch {
        return "QPay нэхэмжлэхийг цуцалж чадсангүй. Төлбөрийн төлөвийг шалгана уу.";
      }
      if (paid) redirect(`/admin/orders/${id}?updated=1`);
    }
    next = { ...order, status: "cancelled" };
  } else {
    return "Энэ үйлдлийг одоогийн төлөвт хийх боломжгүй.";
  }

  if (!await updateOrder(next, order)) {
    return "Захиалгын төлөв өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.";
  }
  refreshOrderPages(id);
  redirect(`/admin/orders/${id}?updated=1`);
}
