import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs, HeadersFunction } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { boundary } from "@shopify/shopify-app-react-router/server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  // Get loyalty settings for this shop
  let settings = await db.loyaltySettings.findUnique({ where: { shop: session.shop } });
  if (!settings) {
    settings = await db.loyaltySettings.create({
      data: {
        shop: session.shop,
        pointsPerCurrency: 1,
        currencyCode: "INR",
        signupBonus: 100,
        firstPurchaseBonus: 50,
        prepaidBonus: 70,
        pointNameSingular: "Point",
        pointNamePlural: "Points",
      },
    });
  }

  // Get app statistics
  const [customerCount, totalPoints, transactionCount, redemptionCount] = await Promise.all([
    db.loyaltyCustomer.count({ where: { shop: session.shop } }),
    db.loyaltyCustomer.aggregate({
      where: { shop: session.shop },
      _sum: { pointsBalance: true }
    }),
    db.loyaltyTransaction.count({ where: { shop: session.shop } }),
    db.loyaltyRedemption.count({ where: { shop: session.shop } })
  ]);

  return { 
    shop: session.shop,
    settings,
    stats: {
      customerCount,
      totalPoints: totalPoints._sum.pointsBalance || 0,
      transactionCount,
      redemptionCount
    }
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  const formData = await request.formData();
  const action = formData.get("action") as string;

  if (action === "updateSettings") {
    const settingsData = {
      currencyCode: formData.get("currencyCode") as string,
      pointNameSingular: formData.get("pointNameSingular") as string,
      pointNamePlural: formData.get("pointNamePlural") as string,
    };

    await db.loyaltySettings.update({
      where: { shop: session.shop },
      data: settingsData
    });
    return { success: true, message: "Settings updated successfully!" };
  }

  if (action === "resetData") {
    // Reset all loyalty data (use with caution!)
    await db.$transaction([
      db.loyaltyRedemption.deleteMany({ where: { shop: session.shop } }),
      db.loyaltyTransaction.deleteMany({ where: { shop: session.shop } }),
      db.loyaltyCustomer.deleteMany({ where: { shop: session.shop } }),
      db.loyaltyTier.deleteMany({ where: { shop: session.shop } }),
    ]);
    return { success: true, message: "All loyalty data has been reset!" };
  }

  return { success: false, message: "Invalid action" };
};

export default function Settings() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const shopify = useAppBridge();

  const [settings, setSettings] = useState({
    currencyCode: data.settings.currencyCode,
    pointNameSingular: data.settings.pointNameSingular,
    pointNamePlural: data.settings.pointNamePlural,
  });

  const isLoading = fetcher.state === "submitting";

  useEffect(() => {
    if (fetcher.data?.message) {
      shopify.toast.show(fetcher.data.message);
    }
  }, [fetcher.data?.message, shopify]);

  const handleInputChange = (field: string, value: string) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("action", "updateSettings");
    Object.entries(settings).forEach(([key, value]) => {
      formData.append(key, value);
    });
    fetcher.submit(formData, { method: "POST" });
  };

  const handleResetData = () => {
    if (confirm("⚠️ WARNING: This will permanently delete ALL loyalty data including customers, points, transactions, and redemptions. This action cannot be undone. Are you sure?")) {
      if (confirm("Are you absolutely sure? This will delete everything!")) {
        const formData = new FormData();
        formData.append("action", "resetData");
        fetcher.submit(formData, { method: "POST" });
      }
    }
  };

  return (
    <s-page heading="App Settings">
      <s-button slot="primary-action" onClick={() => window.history.back()}>
        Back to Dashboard
      </s-button>

      <s-section heading="Navigation">
        <s-stack direction="inline" gap="base">
          <s-button href="/app">Dashboard</s-button>
          <s-button href="/app/points">Points Engine</s-button>
          <s-button href="/app/redemption">Redemption</s-button>
          <s-button href="/app/customers">Customers</s-button>
          <s-button href="/app/transactions">Transactions</s-button>
          <s-button href="/app/settings" variant="primary">Settings</s-button>
        </s-stack>
      </s-section>

      <s-section heading="App Statistics">
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text>Total Customers</s-text>
            <s-text>{data.stats.customerCount}</s-text>
          </s-box>
          
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text>Total Points Issued</s-text>
            <s-text>{data.stats.totalPoints}</s-text>
          </s-box>
          
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text>Total Transactions</s-text>
            <s-text>{data.stats.transactionCount}</s-text>
          </s-box>
          
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text>Total Redemptions</s-text>
            <s-text>{data.stats.redemptionCount}</s-text>
          </s-box>
        </s-stack>
      </s-section>

      <s-section heading="General Settings">
        <s-paragraph>
          Configure general app settings and display preferences.
        </s-paragraph>
        
        <form onSubmit={handleSubmit}>
          <s-stack direction="block" gap="base">
            <s-text-field
              label="Currency Code"
              value={settings.currencyCode}
              onChange={(e) => handleInputChange("currencyCode", e.target.value)}
              required
            />

            <s-stack direction="inline" gap="base">
              <s-text-field
                label="Point Name (Singular)"
                value={settings.pointNameSingular}
                onChange={(e) => handleInputChange("pointNameSingular", e.target.value)}
                required
              />
              <s-text-field
                label="Point Name (Plural)"
                value={settings.pointNamePlural}
                onChange={(e) => handleInputChange("pointNamePlural", e.target.value)}
                required
              />
            </s-stack>
          </s-stack>

          <s-stack direction="inline" gap="base">
            <s-button 
              type="submit" 
              variant="primary"
              {...(isLoading ? { loading: true } : {})}
            >
              Save Settings
            </s-button>
            <s-button type="button" onClick={() => setSettings({
              currencyCode: data.settings.currencyCode,
              pointNameSingular: data.settings.pointNameSingular,
              pointNamePlural: data.settings.pointNamePlural,
            })}>
              Reset
            </s-button>
          </s-stack>
        </form>
      </s-section>

      <s-section heading="Webhook Configuration">
        <s-paragraph>
          The following webhooks are automatically configured:
        </s-paragraph>
        <s-unordered-list>
          <s-list-item><strong>customers/create</strong> - Awards signup bonus points</s-list-item>
          <s-list-item><strong>orders/paid</strong> - Creates pending points for purchases</s-list-item>
          <s-list-item><strong>fulfillments/create</strong> - Activates pending points</s-list-item>
          <s-list-item><strong>orders/cancelled</strong> - Reverses points for cancelled orders</s-list-item>
          <s-list-item><strong>refunds/create</strong> - Reverses points for refunded orders</s-list-item>
        </s-unordered-list>
      </s-section>

      <s-section heading="API Documentation">
        <s-paragraph>
          Available API endpoints for integration:
        </s-paragraph>
        <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
          <s-text><strong>GET</strong> /api/loyalty/balance?customerId=123</s-text>
          <s-text>Returns customer balance and available redemption tiers</s-text>
          <br />
          <s-text><strong>POST</strong> /api/loyalty/redeem</s-text>
          <s-text>Body: {"{"}"customerId": "123", "tierId": "tier-uuid"{"}"}</s-text>
          <s-text>Redeems points for a discount code</s-text>
          <br />
          <s-text><strong>GET</strong> /api/loyalty/redemptions?customerId=123</s-text>
          <s-text>Returns customer's redemption history</s-text>
        </s-box>
      </s-section>

      <s-section heading="Danger Zone">
        <s-paragraph>
          ⚠️ These actions are irreversible and will permanently delete data.
        </s-paragraph>
        
        <s-box padding="base" borderWidth="base" borderRadius="base">
          <s-text>Reset All Data</s-text>
          <s-text>
            This will permanently delete all customers, points, transactions, redemptions, and tiers.
            Use this only when testing or starting fresh.
          </s-text>
          <s-button 
            variant="secondary" 
            onClick={handleResetData}
            {...(isLoading ? { loading: true } : {})}
          >
            Reset All Loyalty Data
          </s-button>
        </s-box>
      </s-section>

      <s-section heading="App Information">
        <s-stack direction="block" gap="tight">
          <s-text><strong>App Version:</strong> 1.0.0</s-text>
          <s-text><strong>Shop:</strong> {data.shop}</s-text>
          <s-text><strong>Database:</strong> SQLite (Development)</s-text>
          <s-text><strong>Framework:</strong> React Router + Shopify App Bridge</s-text>
        </s-stack>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};