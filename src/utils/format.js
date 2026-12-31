export const rupees = (n) => `₹${Math.round(Number(n || 0)).toLocaleString("en-IN")}`;

export const distance = (km) => (km < 1 ? "under 1 km" : `${km} km`);

const STATUS_LABELS = {
  CREATED: "Order received",
  VALIDATED: "Order received",
  KITCHEN_ASSIGNED: "With the kitchen",
  COOKING: "Cooking",
  READY: "Ready",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const statusLabel = (status) => STATUS_LABELS[status] || status;
