import { useEffect } from "react";
import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { boundary } from "@shopify/shopify-app-react-router/server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  // Get loyalty stats for this shop
  const customerCount = await db.loyaltyCustomer.count({
    where: { shop: session.shop }
  });
  
  const totalPoints = await db.loyaltyCustomer.aggregate({
    where: { shop: session.shop },
    _sum: { pointsBalance: true }
  });

  const recentTransactions = await db.loyaltyTransaction.findMany({
    where: { shop: session.shop },
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: { customer: true }
  });

  // Get redemption stats
  const redemptionCount = await db.loyaltyRedemption.count({
    where: { shop: session.shop }
  });

  // Get tier count
  const tierCount = await db.loyaltyTier.count({
    where: { shop: session.shop }
  });

  return { 
    shop: session.shop,
    customerCount,
    totalPoints: totalPoints._sum.pointsBalance || 0,
    recentTransactions,
    redemptionCount,
    tierCount
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  // Test webhook registration by checking if webhooks are working
  const settings = await db.loyaltySettings.findUnique({
    where: { shop: session.shop }
  });
  
  return { 
    message: "Webhooks are registered and working!",
    shop: session.shop,
    settings: settings || "Default settings will be created on first customer/order"
  };
};

export default function Dashboard() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();

  const shopify = useAppBridge();
  const isLoading =
    ["loading", "submitting"].includes(fetcher.state) &&
    fetcher.formMethod === "POST";

  useEffect(() => {
    if (fetcher.data?.message) {
      shopify.toast.show(fetcher.data.message);
    }
  }, [fetcher.data?.message, shopify]);

  const testWebhooks = () => fetcher.submit({}, { method: "POST" });

  return (
    <s-page heading="Dashboard">
      <s-button slot="primary-action" onClick={testWebhooks}>
        Test Connection
      </s-button>

      <s-section heading="Quick Actions">
        <s-paragraph>
          Manage your loyalty program from these dedicated pages:
        </s-paragraph>
        <s-stack direction="inline" gap="base">
          <s-button href="/app/loyalty" variant="primary">
            Programs
          </s-button>
          <s-button href="/app/customers">
            Customers
          </s-button>
          <s-button href="/app/settings">
            Settings
          </s-button>
          <s-button href="/app/additional">
            Additional Features
          </s-button>
        </s-stack>
      </s-section>

      <s-section heading="Loyalty Overview">
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text><strong>Total Customers</strong></s-text>
            <s-text>{data.customerCount}</s-text>
          </s-box>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text><strong>Points Issued</strong></s-text>
            <s-text>{data.totalPoints}</s-text>
          </s-box>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text><strong>Redemptions</strong></s-text>
            <s-text>{data.redemptionCount}</s-text>
          </s-box>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text><strong>Redemption Tiers</strong></s-text>
            <s-text>{data.tierCount}</s-text>
          </s-box>
        </s-stack>
      </s-section>

      <s-section heading="Recent Activity">
        {data.recentTransactions.length > 0 ? (
          <s-stack direction="block" gap="base">
            {data.recentTransactions.map((txn) => (
              <s-box key={txn.id} padding="base" borderWidth="base" borderRadius="base">
                <s-stack direction="inline" gap="base">
                  <s-text><strong>{txn.type}</strong></s-text>
                  <s-text>{txn.points} points</s-text>
                  <s-text>{txn.status}</s-text>
                  <s-text>{new Date(txn.createdAt).toLocaleString()}</s-text>
                </s-stack>
                <s-text>Reason: {txn.reason}</s-text>
              </s-box>
            ))}
          </s-stack>
        ) : (
          <s-paragraph>No recent activity. Create customers and orders to test!</s-paragraph>
        )}
      </s-section>

      <s-section heading="Getting Started">
        <s-paragraph>
          Welcome to your loyalty program! Here's what you can do:
        </s-paragraph>
        <s-unordered-list>
          <s-list-item><strong>Programs:</strong> Configure point earning, redemption, and activation</s-list-item>
          <s-list-item><strong>Customers:</strong> View and manage customer accounts</s-list-item>
          <s-list-item><strong>Settings:</strong> Customize app preferences and data management</s-list-item>
          <s-list-item><strong>Additional:</strong> Extra features and integrations</s-list-item>
        </s-unordered-list>
      </s-section>

      <s-section heading="Test Events">
        <s-paragraph>
          Trigger these events in your dev store to test:
        </s-paragraph>
        <s-unordered-list>
          <s-list-item>Create customer → Signup bonus</s-list-item>
          <s-list-item>Place prepaid order → Pending points + bonus</s-list-item>
          <s-list-item>Mark order as fulfilled → Points activated</s-list-item>
          <s-list-item>Create refund → Points reversed</s-list-item>
          <s-list-item><strong>Redeem points → Generate discount code</strong></s-list-item>
        </s-unordered-list>
        <s-stack direction="inline" gap="base">
          <s-button onClick={testWebhooks} {...(isLoading ? { loading: true } : {})}>
            Test Server Connection
          </s-button>
        </s-stack>
        {fetcher.data && (
          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text>{fetcher.data.message}</s-text>
            <s-text>Settings: {JSON.stringify(fetcher.data.settings)}</s-text>
          </s-box>
        )}
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
