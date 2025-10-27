import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import loyalty from "../services/loyalty.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const { customerId, tierId } = await request.json();

    if (!customerId || !tierId) {
      return Response.json({ error: "Customer ID and Tier ID are required" }, { status: 400 });
    }

    const result = await loyalty.redeemPoints(session, customerId, tierId);

    return Response.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error("Error redeeming points:", error);
    
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    
    return Response.json({ 
      error: errorMessage 
    }, { status: 400 });
  }
};
