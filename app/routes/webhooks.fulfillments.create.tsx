import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import loyalty from "../services/loyalty.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { payload, topic, shop } = await authenticate.webhook(request);
  console.log(`Received ${topic} webhook for ${shop}`);

  await loyalty.handleFulfillmentCreate(shop, payload);

  return new Response();
};
