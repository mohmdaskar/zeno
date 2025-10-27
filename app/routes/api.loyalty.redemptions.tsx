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
    const redemptions = await loyalty.getCustomerRedemptions(session.shop, customerId);

    return Response.json({
      redemptions: redemptions.map(redemption => ({
        id: redemption.id,
        pointsSpent: redemption.pointsSpent,
        code: redemption.code,
        type: redemption.type,
        value: redemption.value,
        createdAt: redemption.createdAt
      }))
    });
  } catch (error) {
    console.error("Error fetching redemption history:", error);
    return Response.json({ error: "Failed to fetch redemption history" }, { status: 500 });
  }
};
