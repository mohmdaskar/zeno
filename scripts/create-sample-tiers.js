import db from "../app/db.server.js";

async function createSampleTiers() {
  try {
    console.log("Creating sample redemption tiers...");
    
    // Replace with your actual shop domain
    const shop = "your-shop.myshopify.com";
    
    const sampleTiers = [
      {
        shop: shop,
        name: "₹50 Off",
        points: 500,
        discountType: "FLAT",
        discountValue: 50,
      },
      {
        shop: shop,
        name: "₹100 Off", 
        points: 1000,
        discountType: "FLAT",
        discountValue: 100,
      },
      {
        shop: shop,
        name: "₹200 Off",
        points: 2000,
        discountType: "FLAT",
        discountValue: 200,
      },
      {
        shop: shop,
        name: "10% Off",
        points: 750,
        discountType: "PERCENT",
        discountValue: 10,
      },
      {
        shop: shop,
        name: "15% Off",
        points: 1200,
        discountType: "PERCENT", 
        discountValue: 15,
      },
      {
        shop: shop,
        name: "20% Off",
        points: 1800,
        discountType: "PERCENT", 
        discountValue: 20,
      }
    ];

    for (const tier of sampleTiers) {
      await db.loyaltyTier.create({
        data: tier
      });
      console.log(`✅ Created tier: ${tier.name} - ${tier.points} points → ${tier.discountType === 'FLAT' ? '₹' : ''}${tier.discountValue}${tier.discountType === 'PERCENT' ? '%' : ''} off`);
    }

    console.log("\n🎉 Sample redemption tiers created successfully!");
    console.log("You can now test the redemption feature in your app.");
  } catch (error) {
    console.error("❌ Error creating sample tiers:", error);
  } finally {
    await db.$disconnect();
  }
}

createSampleTiers();