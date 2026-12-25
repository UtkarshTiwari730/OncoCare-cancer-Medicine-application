import Inventory from "../models/Inventory.js";

// Return a cancelled order's quantities to pharmacy stock.
export default async function restock(order) {
  for (const item of order.items) {
    await Inventory.updateOne(
      { pharmacy: item.pharmacy, medicine: item.medicine },
      { $inc: { stockQuantity: item.quantity }, $set: { isAvailable: true } }
    );
  }
}
