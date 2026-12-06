"use client";

import { useActionState, useState } from "react";
import { currency } from "@/lib/doors";
import { deliveryZones, fulfillmentLabels, initialPaymentAmount, isDeliveryZone, orderQuote, paymentPlanLabels,
  type DeliveryZone, type Fulfillment, type PaymentPlan } from "@/lib/orders";
import type { CheckoutState } from "./actions";

type Props = {
  sizeOptions: string[];
  openingOptions: string[];
  price: number;
  pickupPrice: number | null;
  action: (state: CheckoutState, data: FormData) => Promise<CheckoutState>;
};

export function CheckoutForm({ sizeOptions, openingOptions, price, pickupPrice, action }: Props) {
  const [{ error, values }, submit, pending] = useActionState(action, {});
  const [fulfillment, setFulfillment] = useState<Fulfillment>("pickup");
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone | "">("");
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>("full");
  const [quantity, setQuantity] = useState("1");
  const delivering = fulfillment === "delivery";
  const quote = orderQuote({ price, pickupPrice }, Number(quantity), fulfillment, deliveryZone || null);
  const initial = quote ? initialPaymentAmount(quote.total, paymentPlan) : undefined;

  // Keep the selected fulfillment and entered address when the action returns a validation error.
  return <form className="admin-form" action={submit} onReset={(event) => event.preventDefault()}>
    <div className="form-grid">
      <label>Хэмжээ<select name="size" defaultValue={values?.size}>{sizeOptions.map((size) => <option key={size}>{size}</option>)}</select></label>
      <label>Онгойх чиглэл<select name="opening" defaultValue={values?.opening}>{openingOptions.map((opening) => <option key={opening}>{opening}</option>)}</select></label>
      <label>Тоо ширхэг<input name="quantity" type="number" required min={1} max={99} step={1} value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label>
      <label>Авах хэлбэр<select name="fulfillment" value={fulfillment} onChange={(event) => setFulfillment(event.target.value as Fulfillment)}>
        <option value="pickup">{fulfillmentLabels.pickup}</option><option value="delivery">{fulfillmentLabels.delivery}</option>
      </select></label>
      {delivering && <label className="full">Хүргэлтийн бүс
        <select name="deliveryZone" required value={deliveryZone} onChange={(event) => {
          const zone = event.target.value;
          setDeliveryZone(isDeliveryZone(zone) ? zone : "");
        }}>
          <option value="">Бүсээ сонгоно уу</option>
          {Object.entries(deliveryZones).map(([zone, { label, fee }]) =>
            <option key={zone} value={zone}>{label} · {currency(fee)}</option>
          )}
        </select>
        <small>Хүргэлт 1 өдрийн дараа очно.</small>
      </label>}
      <label>Нэр<input name="name" autoComplete="name" required maxLength={80} defaultValue={values?.name} /></label>
      <label>Утас<input type="tel" name="phone" autoComplete="tel" required maxLength={24} placeholder="99112233" defaultValue={values?.phone} /></label>
      <label className="full">
        {delivering ? "Хүргэлтийн хаяг" : "Хаяг (заавал бөглөхгүй)"}
        <textarea name="address" autoComplete="street-address" required={delivering} rows={2}
          maxLength={240} defaultValue={values?.address} />
      </label>
    </div>
    <label>Төлбөрийн нөхцөл
      <select name="paymentPlan" value={paymentPlan} onChange={(event) => setPaymentPlan(event.target.value as PaymentPlan)}>
        <option value="full">{paymentPlanLabels.full}</option>
        <option value="deposit">{paymentPlanLabels.deposit}</option>
      </select>
    </label>
    <div aria-live="polite">
      {quote?.delivery && <dl className="order-breakdown">
        <div><dt>Барааны дүн</dt><dd>{currency(quote.subtotal)}</dd></div>
        <div><dt>Хүргэлт, суулгалт</dt><dd>{currency(quote.delivery.fee)}</dd></div>
      </dl>}
      <div className="order-amount"><span>Нийт дүн</span><strong>{quote ? currency(quote.total) : "—"}</strong></div>
      {quote && initial !== undefined && paymentPlan === "deposit" && <dl className="order-breakdown payment-breakdown">
        <div><dt>Урьдчилгаа (10%)</dt><dd>{currency(initial)}</dd></div>
        <div><dt>Үлдэгдэл төлбөр</dt><dd>{currency(quote.total - initial)}</dd></div>
      </dl>}
    </div>
    {paymentPlan === "deposit" && <p className="order-note">Үлдэгдэл төлбөрийг дэлгүүртэй тохирч төлнө.</p>}
    <p className="order-note">Дэлгүүр захиалга, эцсийн дүнг баталгаажуулсны дараа төлбөрийн мэдээлэл харагдана.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button primary" type="submit" disabled={pending}>{pending ? "Илгээж байна…" : "Захиалга илгээх"}</button>
  </form>;
}
