import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import StoreSettings from "../models/StoreSettings.js";
import Coupon from "../models/Coupon.js";
import EmailOtp from "../models/EmailOtp.js";
import { calculateDiscount } from "./coupons.js";
import { hashVerificationToken, normalizeEmail } from "./otpSecurity.js";
import { addTrackingLog, getStatusTrackingCopy } from './trackingLogs.js';
import { effectiveSellingPrice } from './productPricing.js';

export class OrderError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function placeOrder({ requestId, contact, items, couponCode, checkoutSessionId, verificationToken }) {
  if (typeof requestId !== "string" || !/^[a-zA-Z0-9-]{16,80}$/.test(requestId))
    throw new OrderError("A valid order request ID is required.");
  const fields = ["name", "phone", "district", "thana", "area", "streetAddress"];
  if (
    !contact ||
    fields.some(
      (field) =>
        typeof contact[field] !== "string" ||
        !contact[field].trim() ||
        contact[field].length > 300,
    )
  ) {
    throw new OrderError("Complete the delivery contact information.");
  }
  const email = normalizeEmail(contact.email);
  if (!email)
    throw new OrderError("Enter a valid email address.");
  if (typeof checkoutSessionId !== "string" || typeof verificationToken !== "string" || verificationToken.length < 32 || verificationToken.length > 256)
    throw new OrderError("Verify your email before placing the order.", 403);
  if (!Array.isArray(items) || !items.length || items.length > 50)
    throw new OrderError("Choose at least one product.");
  const quantities = new Map();
  for (const item of items) {
    if (
      typeof item?.slug !== "string" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 100
    ) {
      throw new OrderError("Invalid product quantity.");
    }
    quantities.set(item.slug, (quantities.get(item.slug) || 0) + item.quantity);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const existing = await Order.findOne({ requestId }).session(session);
      if (existing) {
        result = existing;
        return;
      }
      const consumedVerification = await EmailOtp.findOneAndUpdate({
        checkoutSessionId,
        email,
        verified: true,
        verificationTokenHash: hashVerificationToken(verificationToken),
        verificationTokenExpiresAt: { $gt: new Date() },
        tokenUsedAt: null,
      }, { $set: { tokenUsedAt: new Date() } }, { new: true, session });
      if (!consumedVerification)
        throw new OrderError("Email verification is missing, expired, or already used. Verify your email again.", 403);
      const settings = await StoreSettings.findOne({ key: "store" }).session(
        session,
      );
      if (!settings)
        throw new OrderError("Delivery settings are not configured.", 503);
      const snapshots = [];
      for (const [slug, quantity] of quantities) {
        const product = await Product.findOneAndUpdate(
          { slug, active: true, stock: { $gte: quantity } },
          { $inc: { stock: -quantity, reserved: quantity } },
          { new: true, session },
        );
        if (!product)
          throw new OrderError(
            "A product is unavailable or has insufficient stock: " + slug,
            409,
          );
        snapshots.push({
          product: product._id,
          slug: product.slug,
          title: product.title,
          sku: product.sku,
          brand: product.brand,
          quantity,
          unitPrice: effectiveSellingPrice(product),
          unitCost: Number.isFinite(product.costPrice) ? product.costPrice : undefined,
          regularPrice: product.regularPrice,
          specifications: Object.fromEntries(product.specifications || []),
        });
      }
      const subtotal = snapshots.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0,
      );
      let couponDiscount = 0;
      let appliedCode = "";
      if (couponCode) {
        if (typeof couponCode !== "string")
          throw new OrderError("Coupon is unavailable for this order.");
        const coupon = await Coupon.findOne({
          code: couponCode.trim().toUpperCase(),
        }).session(session);
        const discount = calculateDiscount(coupon, subtotal);
        if (discount == null)
          throw new OrderError("Coupon is unavailable for this order.");
        couponDiscount = discount;
        appliedCode = coupon.code;
        await Coupon.updateOne(
          { _id: coupon._id },
          { $inc: { uses: 1 } },
          { session },
        );
      }
      const [order] = await Order.create(
        [
          {
            requestId,
            number: "TC-" + randomUUID().slice(0, 12).toUpperCase(),
            contact: {
              name: contact.name.trim(),
              phone: contact.phone.trim(),
              district: contact.district.trim(),
              thana: contact.thana.trim(),
              area: contact.area.trim(),
              streetAddress: contact.streetAddress.trim(),
              address: [contact.thana, contact.area, contact.streetAddress].map((value) => value.trim()).join(", "),
              city: contact.district.trim(),
              email,
            },
            items: snapshots,
            subtotal,
            deliveryCharge: settings.deliveryCharge,
            couponCode: appliedCode,
            couponDiscount,
            total: subtotal - couponDiscount + settings.deliveryCharge,
            reservation: {
              state: "reserved",
              expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
            history: [{ status: "pending" }],
          },
        ],
        { session },
      );
      await addTrackingLog({
        order,
        event: 'order_placed',
        sourceKey: 'history-0',
        status: 'pending',
        title: 'Order placed',
        message: 'We received your order. It is waiting for confirmation.',
        actor: { type: 'customer' }
      }, session);
      result = order;
    });
    return result;
  } catch (error) {
    if (error.code === 11000) {
      const existing = await Order.findOne({ requestId });
      if (existing) return existing;
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

const transitions = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["ready_to_ship", "cancelled"],
  ready_to_ship: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

// Internal order operations. The administration interface is still pending.
export async function changeOrderStatus(number, nextStatus, actor = { type: 'admin', name: 'Store team' }) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const order = await Order.findOne({ number }).session(session);
      if (!order) throw new OrderError("Order not found.", 404);
      if (!transitions[order.status]?.includes(nextStatus))
        throw new OrderError("Invalid order transition.", 409);
      if (
        nextStatus === "confirmed" &&
        order.reservation.expiresAt <= new Date()
      )
        throw new OrderError("Reservation has expired.", 409);
      if (
        nextStatus === "cancelled" &&
        order.reservation.state === "reserved"
      ) {
        for (const item of order.items)
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity, reserved: -item.quantity } },
            { session },
          );
        order.reservation.state = "released";
      }
      if (
        nextStatus === "delivered" &&
        order.reservation.state === "reserved"
      ) {
        for (const item of order.items)
          await Product.updateOne(
            { _id: item.product },
            { $inc: { reserved: -item.quantity } },
            { session },
          );
        order.reservation.state = "consumed";
      }
      if (nextStatus === "returned" && order.reservation.state === "consumed") {
        for (const item of order.items)
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session },
          );
        order.reservation.state = "released";
      }
      order.status = nextStatus;
      order.history.push({ status: nextStatus });
      await order.save({ session });
      const [title, message] = getStatusTrackingCopy(nextStatus, actor.type);
      await addTrackingLog({
        order,
        event: nextStatus === 'cancelled' && actor.type === 'system' ? 'reservation_expired' : 'status_changed',
        sourceKey: 'history-' + (order.history.length - 1),
        status: nextStatus,
        title,
        message,
        actor
      }, session);
      result = order;
    });
    return result;
  } finally {
    await session.endSession();
  }
}

// Collection is recorded separately from delivery.
export async function recordCollection(
  number,
  { amount, collectedBy, date = new Date() },
  actor = { type: 'admin', name: collectedBy },
) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const order = await Order.findOne({ number }).session(session);
      if (!order) throw new OrderError("Order not found.", 404);
      if (order.status !== "delivered" || order.paymentStatus !== "pending")
        throw new OrderError("Collection cannot be recorded for this order.", 409);
      if (
        amount !== order.total ||
        typeof collectedBy !== "string" ||
        !collectedBy.trim()
      )
        throw new OrderError("Enter the order total and collector name.");
      order.paymentStatus = "paid";
      order.codCollection = { amount, collectedBy: collectedBy.trim(), date };
      await order.save({ session });
      await addTrackingLog({
        order,
        event: 'cod_collected',
        sourceKey: 'cod-collected',
        status: order.status,
        title: 'COD payment collected',
        message: 'Cash on delivery payment has been collected.',
        actor,
        amount,
        metadata: { collectedBy: collectedBy.trim() }
      }, session);
      result = order;
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function expireReservations() {
  const pending = await Order.find({
    status: "pending",
    "reservation.state": "reserved",
    "reservation.expiresAt": { $lte: new Date() },
  })
    .select("number")
    .limit(100)
    .lean();
  for (const order of pending) {
    try {
      await changeOrderStatus(order.number, "cancelled", { type: 'system', name: 'Reservation expiry worker' });
    } catch (error) {
      if (!(error instanceof OrderError)) throw error;
    }
  }
  return pending.length;
}
