"use client";

import { useActionState } from "react";
import type { OrderStatus } from "@/lib/orders";
import { advanceOrder } from "./actions";

type Operation = "confirm" | "check-qpay" | "complete" | "cancel";

const labels: Record<Operation, string> = {
  confirm: "Захиалга баталгаажуулах",
  "check-qpay": "QPay төлбөр шалгах",
  complete: "Биелсэн гэж тэмдэглэх",
  cancel: "Захиалга цуцлах",
};

export function OrderActionForm({ id, status, operation }: {
  id: string; status: OrderStatus; operation: Operation;
}) {
  const [error, submit, pending] = useActionState(advanceOrder.bind(null, id, status), "");

  return <form className="admin-form" action={submit} onSubmit={(event) => {
    if (operation === "cancel" && !window.confirm("Энэ захиалгыг цуцлах уу?")) {
      event.preventDefault();
    }
  }}>
    <input type="hidden" name="operation" value={operation} />
    {error && <p className="form-error" role="alert">{error}</p>}
    <button type="submit" className={`button ${operation === "cancel" ? "outline" : "primary"}`} disabled={pending}>
      {pending ? "Хүлээнэ үү…" : labels[operation]}
    </button>
  </form>;
}
