
import express from "express";
import mongoose from "mongoose";

import Order from "../models/order.js";
import Notification from "../models/Notification.js";
import Inventory from "../models/Inventory.js";
import Pharmacy from "../models/pharmacy.js";
import restock from "../services/restock.js";
import protect from "../middleware/authmiddleware.js";

const router = express.Router();

router.use(protect);

// Notification messages
const notificationMessages = {
  confirmed: "Your order has been confirmed by the pharmacy.",
  processing: "Your order is now being prepared.",
  shipped: "Your order has been shipped.",
  delivered: "Your order has been delivered.",
  cancelled: "Your order has been cancelled.",
};

// Allowed order status transitions
const allowedTransitions = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

// GET patient notifications
router.get("/notifications/my", async (req, res) => {
  try {
    if (req.user.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Access denied.",
      });
    }

    const notifications = await Notification.find({
      patient: req.user.userId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      notifications,
    });
  } catch (error) {
    console.error("FETCH NOTIFICATIONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch notifications.",
    });
  }
});

// MARK notification as read
router.patch("/notifications/:notificationId/read", async (req, res) => {
  try {
    if (req.user.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Access denied.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.notificationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.notificationId,
        patient: req.user.userId,
      },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      notification,
    });
  } catch (error) {
    console.error("UPDATE NOTIFICATION ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update notification.",
    });
  }
});

// GET patient's order history and tracking history
router.get("/my", async (req, res) => {
  try {
    if (req.user.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can view their orders.",
      });
    }

    const orders = await Order.find({
      patient: req.user.userId,
    })
      .populate("items.medicine", "name")
      .populate("items.pharmacy", "pharmacyName")
      .populate("trackingHistory.updatedBy", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("FETCH ORDERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch order history.",
    });
  }
});

// GET pharmacy orders
router.get("/pharmacy", async (req, res) => {
  try {
    if (req.user.role !== "pharmacy") {
      return res.status(403).json({
        success: false,
        message: "Only pharmacies can view these orders.",
      });
    }

    const pharmacy = await Pharmacy.findOne({
      owner: req.user.userId,
    });

    if (!pharmacy) {
      return res.status(404).json({
        success: false,
        message: "Pharmacy profile not found.",
      });
    }

    const pharmacyOrders = await Order.find({
      "items.pharmacy": pharmacy._id,
    })
      .populate("patient", "name email")
      .populate("items.medicine", "name")
      .populate("items.pharmacy", "pharmacyName")
      .sort({ createdAt: -1 });

    const filteredOrders = pharmacyOrders.map((order) => {
      const orderData = order.toObject();

      orderData.items = orderData.items.filter(
        (item) =>
          item.pharmacy?._id?.toString() === pharmacy._id.toString()
      );

      return orderData;
    });

    return res.status(200).json({
      success: true,
      count: filteredOrders.length,
      orders: filteredOrders,
    });
  } catch (error) {
    console.error("FETCH PHARMACY ORDERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch pharmacy orders.",
    });
  }
});

// UPDATE order status and record tracking history
router.patch("/:orderId/status", async (req, res) => {
  try {
    if (req.user.role !== "pharmacy") {
      return res.status(403).json({
        success: false,
        message: "Only pharmacies can update order status.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const { status } = req.body;

    if (!Object.keys(allowedTransitions).includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    const pharmacy = await Pharmacy.findOne({
      owner: req.user.userId,
    });

    if (!pharmacy) {
      return res.status(404).json({
        success: false,
        message: "Pharmacy profile not found.",
      });
    }

    const order = await Order.findOne({
      _id: req.params.orderId,
      "items.pharmacy": pharmacy._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found for this pharmacy.",
      });
    }

    // Prevent processing unpaid Razorpay orders
    if (
      status !== "cancelled" &&
      order.paymentMethod === "razorpay" &&
      order.paymentStatus !== "paid"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment is pending. The order cannot be processed yet.",
      });
    }

    const permittedStatuses = allowedTransitions[order.status] || [];

    if (!permittedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change order from ${order.status} to ${status}.`,
      });
    }

    order.status = status;

    order.trackingHistory.push({
      status,
      message: notificationMessages[status],
      updatedBy: req.user.userId,
      updatedAt: new Date(),
    });

    await order.save();

    if (status === "cancelled") await restock(order);

    await Notification.create({
      patient: order.patient,
      order: order._id,
      message: notificationMessages[status],
      type: status,
    });

    return res.status(200).json({
      success: true,
      message: "Order status and tracking updated successfully.",
      order,
    });
  } catch (error) {
    console.error("UPDATE ORDER STATUS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update order status.",
    });
  }
});

// PLACE patient order
router.post("/", async (req, res) => {
  const session = await mongoose.startSession();

  try {
    if (req.user.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can place orders.",
      });
    }

    const { items, deliveryAddress } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    if (
      typeof deliveryAddress !== "string" ||
      !deliveryAddress.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a delivery address.",
      });
    }

    let createdOrder = null;

    await session.withTransaction(async () => {
      const orderItems = [];
      let totalAmount = 0;

      for (const item of items) {
        const { medicineId, pharmacyId, quantity } = item;

        if (
          !mongoose.isValidObjectId(medicineId) ||
          !mongoose.isValidObjectId(pharmacyId) ||
          !Number.isInteger(quantity) ||
          quantity < 1
        ) {
          throw new Error("Invalid medicine, pharmacy or quantity.");
        }

        const inventory = await Inventory.findOne({
          medicine: medicineId,
          pharmacy: pharmacyId,
          isAvailable: true,
        }).session(session);

        if (!inventory || inventory.stockQuantity < quantity) {
          throw new Error(
            "Medicine is unavailable or has insufficient stock."
          );
        }

        const updatedInventory = await Inventory.findOneAndUpdate(
          {
            _id: inventory._id,
            stockQuantity: { $gte: quantity },
          },
          {
            $inc: { stockQuantity: -quantity },
          },
          {
            new: true,
            session,
          }
        );

        if (!updatedInventory) {
          throw new Error("Stock changed. Please refresh your cart.");
        }

        if (updatedInventory.stockQuantity === 0) {
          updatedInventory.isAvailable = false;
          await updatedInventory.save({ session });
        }

        const price = inventory.price;
        const subtotal = price * quantity;

        totalAmount += subtotal;

        orderItems.push({
          medicine: medicineId,
          pharmacy: pharmacyId,
          quantity,
          price,
          subtotal,
        });
      }

      const orders = await Order.create(
        [
          {
            patient: req.user.userId,
            items: orderItems,
            deliveryAddress: deliveryAddress.trim(),
            totalAmount,

            // Payment information
            paymentStatus: "pending",
            paymentMethod: "razorpay",

            status: "pending",

            trackingHistory: [
              {
                status: "pending",
                message: "Your order has been placed successfully.",
                updatedBy: req.user.userId,
                updatedAt: new Date(),
              },
            ],
          },
        ],
        { session }
      );

      createdOrder = orders[0];
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      orderId: createdOrder._id,
      order: createdOrder,
    });
  } catch (error) {
    console.error("PLACE ORDER ERROR:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to place order.",
    });
  } finally {
    await session.endSession();
  }
});

export default router;

