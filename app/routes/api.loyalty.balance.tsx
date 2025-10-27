import type { LoaderFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import loyalty from "../services/loyalty.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const url = new URL(request.url);
  const customerId = url.searchParams.get("customerId");

  if (!customerId) {
    return Response.json({ error: "Customer ID is required" }, { status: 400 });
  }

  try {
    const [balance, tiers] = await Promise.all([
      loyalty.getCustomerBalance(session.shop, customerId),
      loyalty.getAvailableTiers(session.shop)
    ]);

    return Response.json({
      balance,
      tiers: tiers.map(tier => ({
        id: tier.id,
        name: tier.name,
        points: tier.points,
        discountType: tier.discountType,
        discountValue: tier.discountValue,
        productVariantId: tier.productVariantId
      }))
    });
  } catch (error) {
    console.error("Error fetching loyalty balance:", error);
    return Response.json({ error: "Failed to fetch loyalty data" }, { status: 500 });
  }
};
