"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { orderLabels } from "@/lib/orders";
import { checkOrder } from "./actions";

export function OrderLookupForm() {
  const [{ error, order }, submit, pending] = useActionState(checkOrder, {});
  const [phone, setPhone] = useState("");

  return <>
    <form className="admin-form" action={submit} onReset={(event) => event.preventDefault()}>
      <label>Утасны дугаар
        <input name="phone" type="tel" autoComplete="tel" required maxLength={24} placeholder="99112233"
          value={phone} onChange={(event) => setPhone(event.target.value)} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button primary" type="submit" disabled={pending}>
        {pending ? "Шалгаж байна…" : "Шалгах"}
      </button>
    </form>
    <div aria-live="polite">
      {!pending && order === null && <p className="order-lookup-results order-note">Энэ дугаараар бүртгэсэн захиалга олдсонгүй.</p>}
      {!pending && order && <section className="order-lookup-results" aria-label="Сүүлийн захиалга">
        <h2>Сүүлийн захиалга</h2>
        <span className={`order-status status-${order.status}`}>
          {order.status === "new" ? "Хүлээгдэж байна" : orderLabels[order.status]}
        </span>
        {order.receiptId && <Link className="text-button order-lookup-link" href={`/orders/${order.receiptId}`} prefetch={false}>
          Захиалгын дэлгэрэнгүй
        </Link>}
      </section>}
    </div>
  </>;
}
