"use server";

import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { getOrder, updateOrder } from "@/lib/order-store";
import { canConfirmOrder, orderPaymentAmounts, type Order, type OrderStatus } from "@/lib/orders";
import { cancelQPayInvoice } from "@/lib/qpay";
import { reconcileQPayOrder, refreshOrderPages } from "@/lib/qpay-orders";

export async function advanceOrder(id: string, expected: OrderStatus, _: string, form: FormData) {
  if (!await isAdmin()) redirect("/admin");
  const order = await getOrder(id);
  if (!order) return "Захиалга олдсонгүй.";
  if (order.status !== expected) return "Захиалгын төлөв өөрчлөгдсөн байна. Хуудсаа шинэчилнэ үү.";

  let next: Order;
  const operation = form.get("operation");
  if (operation === "confirm" && canConfirmOrder(order)) {
    next = {
      ...order,
      status: "confirmed",
      approvedTotal: orderPaymentAmounts(order).total,
      confirmedAt: new Date().toISOString(),
    };
  } else if (operation === "check-qpay" && order.status === "awaiting_payment" && order.payment?.method === "qpay") {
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
