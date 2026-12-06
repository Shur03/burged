export const orderLabels = {
  new: "Шинэ",
  awaiting_payment: "Төлбөр хүлээж буй",
  paid: "Төлбөр баталгаажсан",
  completed: "Дууссан",
  cancelled: "Цуцлагдсан",
} as const;

export type OrderStatus = keyof typeof orderLabels;

export const fulfillmentLabels = {
  pickup: "Өөрөө авах",
  delivery: "Хүргэлт, суулгалттай авах",
} as const;

export type Fulfillment = keyof typeof fulfillmentLabels;

export const deliveryZones = {
  A: { label: "Хотын А бүс", fee: 150_000 },
  B: { label: "Хотын Б бүс", fee: 200_000 },
} as const;

export type DeliveryZone = keyof typeof deliveryZones;

export function isDeliveryZone(value: string): value is DeliveryZone {
  return Object.hasOwn(deliveryZones, value);
}
export type BankAccount = { name?: string; account: string; holder?: string };
export type BankPayment = { method?: "bank"; total: number; bank: BankAccount; transaction?: string; paidAt?: string };
export type QPayInvoice = { id: string; qrImage: string; links: { name: string; url: string }[] };
export type QPayPayment = {
  method: "qpay"; total: number; callbackToken: string; invoice?: QPayInvoice; transaction?: string; paidAt?: string;
};

export type Order = {
  id: string;
  reference: string;
  createdAt: string;
  status: OrderStatus;
  door: { id: string; title: string; size: string; opening: string; unitPrice: number };
  quantity: number;
  fulfillment: Fulfillment;
  delivery?: { zone: DeliveryZone; fee: number };
  customer: { name: string; phone: string; address: string };
  quotedTotal: number;
  payment?: BankPayment | QPayPayment;
};

export type OrderSummary = Pick<Order, "id" | "reference" | "createdAt" | "status"> & { title: string };

export function orderQuote(
  door: { price: number; pickupPrice: number | null },
  quantity: number,
  fulfillment: Fulfillment,
  zone: DeliveryZone | null,
) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
  if (fulfillment === "delivery" && !zone) return;

  const unitPrice = fulfillment === "pickup" ? door.pickupPrice ?? door.price : door.price;
  const subtotal = unitPrice * quantity;
  const delivery = fulfillment === "delivery" && zone ? { zone, fee: deliveryZones[zone].fee } : undefined;
  const total = subtotal + (delivery?.fee ?? 0);
  if (!Number.isSafeInteger(total) || total < 1) return;
  return { unitPrice, subtotal, delivery, total };
}

export function normalizeOrderPhone(phone: string) {
  return phone.replace(/[\s-]/g, "").replace(/^\+976(?=\d{8}$)/, "");
}

export function formatOrderDate(date: string) {
  return new Intl.DateTimeFormat("mn-MN", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar",
  }).format(new Date(date));
}
