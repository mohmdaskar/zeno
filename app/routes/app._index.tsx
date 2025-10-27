import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    await authenticate.admin(request);
    // If authenticated, redirect to dashboard
    throw redirect("/app/dashboard");
  } catch (error) {
    // If not authenticated, redirect to login
    const url = new URL(request.url);
    const shop = url.searchParams.get("shop");
    
    if (shop) {
      throw redirect(`/auth/login?shop=${shop}`);
    } else {
      throw redirect("/auth/login");
    }
  }
};

export default function AppIndex() {
  return null; // This will never render due to redirect
}