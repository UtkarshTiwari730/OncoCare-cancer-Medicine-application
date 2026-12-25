
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import Order from "./models/order.js";

dotenv.config();

const trackingMessages = {
  pending: "Your order has been placed successfully.",
  confirmed: "Your order has been confirmed by the pharmacy.",
  processing: "Your order is now being prepared.",
  shipped: "Your order has been shipped.",
  delivered: "Your order has been delivered.",
  cancelled: "Your order has been cancelled.",
};

const fixOrderTracking = async () => {
  try {
    await connectDB();

    const orders = await Order.find({
      $or: [
        { trackingHistory: { $exists: false } },
        { trackingHistory: { $size: 0 } },
      ],
    });

    console.log(`Found ${orders.length} orders to update.`);

    for (const order of orders) {
      const status = order.status || "pending";

      order.trackingHistory = [
        {
          status,
          message: trackingMessages[status] || "Order status updated.",
          updatedBy: null,
          updatedAt: order.updatedAt || order.createdAt || new Date(),
        },
      ];

      await order.save();

      console.log(`Updated order ${order._id}: ${status}`);
    }

    console.log("Order tracking migration completed.");
  } catch (error) {
    console.error("Migration error:", error);
  } finally {
    await mongoose.disconnect();
  }
};

fixOrderTracking();
