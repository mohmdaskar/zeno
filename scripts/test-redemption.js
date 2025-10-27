import loyalty from "../app/services/loyalty.server.js";

async function testRedemption() {
  try {
    // Mock session for testing
    const mockSession = {
      shop: "test-shop.myshopify.com",
      accessToken: "test-token"
    };

    // Test getting customer balance
    const balance = await loyalty.getCustomerBalance("test-shop.myshopify.com", "12345");
    console.log("Customer balance:", balance);

    // Test getting available tiers
    const tiers = await loyalty.getAvailableTiers("test-shop.myshopify.com");
    console.log("Available tiers:", tiers);

    console.log("Redemption service test completed!");
  } catch (error) {
    console.error("Error testing redemption:", error);
  }
}

testRedemption();
