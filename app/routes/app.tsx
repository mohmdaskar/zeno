import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { Outlet, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";

import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const { admin } = await authenticate.admin(request);
    return { apiKey: process.env.SHOPIFY_API_KEY || "", authenticated: true };
  } catch (response: any) {
    // If authenticate throws a Response (redirect), rethrow it
    // This allows the embedded app to handle the auth flow properly
    if (response instanceof Response) {
      throw response;
    }
    // Otherwise, return unauthenticated state
    return { apiKey: process.env.SHOPIFY_API_KEY || "", authenticated: false };
  }
};

export default function App() {
  const { apiKey } = useLoaderData<typeof loader>();

  return (
    <AppProvider embedded={true} apiKey={apiKey}>
      <s-app-nav>
        <s-link href="/app">Zeno</s-link>
        <s-link href="/app/loyalty">Programs</s-link>
        <s-link href="/app/customers">Customers</s-link>
        <s-link href="/app/dashboard">Dashboard</s-link>
        <s-link href="/app/settings">Settings</s-link>
        <s-link href="/app/additional">Additional page</s-link>
      </s-app-nav>
      <Outlet />
    </AppProvider>
  );
}

// Shopify needs React Router to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
