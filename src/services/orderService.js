import { PROMO_CODES } from "@/data/locations";
import { SEED_ORDERS } from "@/data/seedOrders";
import { readStorage, ServiceError, simulateRequest, writeStorage } from "./apiClient";

const ORDERS_KEY = "hyd_organic_orders_v1";

function loadOrders() {
  const stored = readStorage(ORDERS_KEY, null);
  if (!stored || stored.length === 0) {
    writeStorage(ORDERS_KEY, SEED_ORDERS);
    return SEED_ORDERS;
  }
  return stored;
}

const STATUS_SEQUENCE = [
  "confirmed",
  "harvesting",
  "packed",
  "out_for_delivery",
  "delivered",
];

export const orderService = {
  async getOrders() {
    return simulateRequest(() => loadOrders(), { delayMs: 180 });
  },

  async getOrderById(id) {
    return simulateRequest(
      () => loadOrders().find((o) => o.id === id || o.orderNumber === id),
      { delayMs: 140 }
    );
  },

  async validatePromoCode(code, subtotal) {
    return simulateRequest(
      () => {
        const normalized = code.trim().toUpperCase();
        const found = PROMO_CODES.find((p) => p.code === normalized);
        if (!found) {
          throw new ServiceError(`Promo code "${normalized}" is invalid or expired.`, 404, false);
        }
        if (subtotal < found.minOrder) {
          throw new ServiceError(
            `Add ₹${found.minOrder - subtotal} more to unlock ${found.code}.`,
            400,
            false
          );
        }
        return found;
      },
      { delayMs: 150 }
    );
  },

  async createOrder(input) {
    return simulateRequest(
      () => {
        if (input.items.length === 0) {
          throw new ServiceError("Your basket is empty.", 400, false);
        }
        const now = new Date();
        const orderNum = `HYD-2612-${Math.floor(1000 + Math.random() * 9000)}`;
        const timeStr = now.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        });

        const newOrder = {
          id: `ord-${Date.now()}`,
          orderNumber: orderNum,
          createdAt: now.toISOString(),
          status: "confirmed",
          items: input.items,
          subtotal: input.subtotal,
          itemSavings: input.itemSavings,
          promoDiscount: input.promoDiscount,
          promoCode: input.promoCode,
          deliveryFee: input.deliveryFee,
          total: input.total,
          address: input.address,
          deliverySlot: input.deliverySlot,
          paymentMethod: input.paymentMethod,
          riderName: "Assigned before dispatch",
          timeline: [
            {
              status: "confirmed",
              title: "Order Confirmed",
              description: `Scheduled for ${input.deliverySlot.dayLabel} (${input.deliverySlot.timeRange}) in ${input.address.area}.`,
              timestamp: timeStr,
              completed: true,
            },
            {
              status: "harvesting",
              title: "Farm Harvest Allocation",
              description: "Partner farms notified for fresh batch picking.",
              completed: false,
            },
            {
              status: "packed",
              title: "Quality Checked & Kraft Packed",
              description: "Hand-sorted at our Shamshabad packhouse.",
              completed: false,
            },
            {
              status: "out_for_delivery",
              title: "Out for Delivery",
              description: `Chilled van dispatch to ${input.address.pincode}.`,
              completed: false,
            },
            {
              status: "delivered",
              title: "Delivered to Doorstep",
              description: `Handover at ${input.address.flatDoor}.`,
              completed: false,
            },
          ],
        };

        const current = loadOrders();
        const updated = [newOrder, ...current];
        writeStorage(ORDERS_KEY, updated);
        return newOrder;
      },
      { delayMs: 280 }
    );
  },

  async advanceOrderStatus(orderId) {
    return simulateRequest(
      () => {
        const orders = loadOrders();
        const idx = orders.findIndex((o) => o.id === orderId);
        if (idx === -1) throw new ServiceError("Order not found.", 404, false);
        const order = orders[idx];
        if (order.status === "cancelled" || order.status === "delivered") {
          return order;
        }
        const curStepIdx = STATUS_SEQUENCE.indexOf(order.status);
        const nextStatus = STATUS_SEQUENCE[Math.min(curStepIdx + 1, STATUS_SEQUENCE.length - 1)];
        const nowStr = new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        });

        const updatedTimeline = order.timeline.map((step) => {
          const stepPos = STATUS_SEQUENCE.indexOf(step.status);
          const nextPos = STATUS_SEQUENCE.indexOf(nextStatus);
          if (stepPos <= nextPos) {
            return {
              ...step,
              completed: true,
              timestamp: step.timestamp ?? nowStr,
            };
          }
          return step;
        });

        const updatedOrder = {
          ...order,
          status: nextStatus,
          riderName: nextStatus === "out_for_delivery" ? "Karthik Reddy" : order.riderName,
          riderPhone: nextStatus === "out_for_delivery" ? "+91 98495 66210" : order.riderPhone,
          timeline: updatedTimeline,
        };

        const nextOrders = [...orders];
        nextOrders[idx] = updatedOrder;
        writeStorage(ORDERS_KEY, nextOrders);
        return updatedOrder;
      },
      { delayMs: 180 }
    );
  },

  async cancelOrder(orderId) {
    return simulateRequest(
      () => {
        const orders = loadOrders();
        const idx = orders.findIndex((o) => o.id === orderId);
        if (idx === -1) throw new ServiceError("Order not found.", 404, false);
        const order = orders[idx];
        if (order.status === "delivered") {
          throw new ServiceError("Delivered orders cannot be cancelled.", 400, false);
        }
        const updatedOrder = { ...order, status: "cancelled" };
        const nextOrders = [...orders];
        nextOrders[idx] = updatedOrder;
        writeStorage(ORDERS_KEY, nextOrders);
        return updatedOrder;
      },
      { delayMs: 180 }
    );
  },
};

