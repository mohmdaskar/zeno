// Temporary mock loyalty service to bypass Prisma issues
export default {
  async handleCustomerCreate(shop: string, payload: any) {
    console.log("Customer created:", shop, payload.id);
  },

  async handleOrderPaid(shop: string, payload: any) {
    console.log("Order paid:", shop, payload.id);
  },

  async handleFulfillmentCreate(shop: string, payload: any) {
    console.log("Fulfillment created:", shop, payload.order_id);
  },

  async handleRefundCreate(shop: string, payload: any) {
    console.log("Refund created:", shop, payload.order_id);
  },

  async getCustomerBalance(shop: string, customerId: string) {
    return 0; // Mock balance
  },

  async getAvailableTiers(shop: string) {
    return []; // Mock empty tiers
  },

  async redeemPoints(session: any, customerId: string, tierId: string) {
    throw new Error("Loyalty service temporarily disabled due to Prisma issues");
  },

  async getCustomerRedemptions(shop: string, customerId: string) {
    return []; // Mock empty redemptions
  },
};