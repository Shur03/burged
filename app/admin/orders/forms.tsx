"use client";

import { useActionState } from "react";
import type { OrderStatus } from "@/lib/orders";
import { advanceOrder } from "./actions";

type Operation = "confirm" | "approve" | "check-qpay" | "complete" | "cancel";

const labels: Record<Operation, string> = {
  confirm: "Захиалга баталгаажуулах",
  approve: "Шилжүүлгийн мэдээлэл харуулах",
  "check-qpay": "QPay төлбөр шалгах",
  complete: "Биелсэн гэж тэмдэглэх",
  cancel: "Захиалга цуцлах",
};

export function OrderActionForm({ id, status, operation, total, qpay = false, deposit = false }: {
  id: string; status: OrderStatus; operation: Operation; total?: number; qpay?: boolean; deposit?: boolean;
}) {
  const [error, submit, pending] = useActionState(advanceOrder.bind(null, id, status), "");

  return <form className="admin-form" action={submit} onSubmit={(event) => {
    if (operation === "cancel" && !window.confirm("Энэ захиалгыг цуцлах уу?")) {
      event.preventDefault();
    }
  }}>
    <input type="hidden" name="operation" value={operation} />
    {operation === "approve" && <label>Батлах нийт дүн (₮)
      <input name="total" type="number" min={1} max={Number.MAX_SAFE_INTEGER} step={1} required defaultValue={total} />
      <small>{deposit ? "Урьдчилгааг баталсан нийт дүнгийн 10%-иар тооцно." : "Барааны бэлэн байдал, хүргэлт, суулгалтыг захиалагчтай тохироод дүнг баталгаажуулна."}</small>
    </label>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <button type="submit" className={`button ${operation === "cancel" ? "outline" : "primary"}`} disabled={pending}>
      {pending ? "Хүлээнэ үү…" : qpay && operation === "approve" ? "Дүн баталж QPay QR үүсгэх" : labels[operation]}
    </button>
  </form>;
}
