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

  return { 
    shop: session.shop,
    settings
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  const formData = await request.formData();
  const settingsData = {
    pointsPerCurrency: parseFloat(formData.get("pointsPerCurrency") as string),
    signupBonus: parseInt(formData.get("signupBonus") as string),
    firstPurchaseBonus: parseInt(formData.get("firstPurchaseBonus") as string),
    prepaidBonus: parseInt(formData.get("prepaidBonus") as string),
    pointsExpireMonths: formData.get("pointsExpireMonths") ? parseInt(formData.get("pointsExpireMonths") as string) : null,
    pointNameSingular: formData.get("pointNameSingular") as string,
    pointNamePlural: formData.get("pointNamePlural") as string,
  };

  await db.loyaltySettings.update({
    where: { shop: session.shop },
    data: settingsData
  });

  return { success: true, message: "Points engine settings updated successfully!" };
};

export default function PointsEngine() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const shopify = useAppBridge();

  const [settings, setSettings] = useState(data.settings);
  const isLoading = fetcher.state === "submitting";

  useEffect(() => {
    if (fetcher.data?.message) {
      shopify.toast.show(fetcher.data.message);
    }
  }, [fetcher.data?.message, shopify]);

  const handleInputChange = (field: string, value: string | number) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    Object.entries(settings).forEach(([key, value]) => {
      formData.append(key, value?.toString() || "");
    });
    fetcher.submit(formData, { method: "POST" });
  };

  return (
    <s-page heading="Points Engine">
      <s-button slot="primary-action" onClick={() => window.history.back()}>
        Back to Dashboard
      </s-button>

      <s-section heading="Navigation">
        <s-stack direction="inline" gap="base">
          <s-button href="/app">Dashboard</s-button>
          <s-button href="/app/points" variant="primary">Points Engine</s-button>
          <s-button href="/app/redemption">Redemption</s-button>
          <s-button href="/app/customers">Customers</s-button>
          <s-button href="/app/transactions">Transactions</s-button>
          <s-button href="/app/settings">Settings</s-button>
        </s-stack>
      </s-section>

      <s-section heading="Point Earning Rules">
        <s-paragraph>
          Configure how customers earn loyalty points in your store.
        </s-paragraph>
        
        <form onSubmit={handleSubmit}>
          <s-stack direction="block" gap="base">
            <s-text-field
              label="Points per ₹1 spent"
              value={settings.pointsPerCurrency.toString()}
              onChange={(e) => handleInputChange("pointsPerCurrency", parseFloat(e.target.value) || 0)}
              type="number"
              step="0.1"
              min="0"
            />

            <s-text-field
              label="Signup Bonus Points"
              value={settings.signupBonus.toString()}
              onChange={(e) => handleInputChange("signupBonus", parseInt(e.target.value) || 0)}
              type="number"
              min="0"
            />

            <s-text-field
              label="First Purchase Bonus"
              value={settings.firstPurchaseBonus.toString()}
              onChange={(e) => handleInputChange("firstPurchaseBonus", parseInt(e.target.value) || 0)}
              type="number"
              min="0"
            />

            <s-text-field
              label="Prepaid Order Bonus"
              value={settings.prepaidBonus.toString()}
              onChange={(e) => handleInputChange("prepaidBonus", parseInt(e.target.value) || 0)}
              type="number"
              min="0"
            />

            <s-text-field
              label="Points Expire After (months)"
              value={settings.pointsExpireMonths?.toString() || ""}
              onChange={(e) => handleInputChange("pointsExpireMonths", e.target.value ? parseInt(e.target.value) : null)}
              type="number"
              min="1"
            />
          </s-stack>

          <s-stack direction="inline" gap="base">
            <s-button 
              type="submit" 
              variant="primary"
              {...(isLoading ? { loading: true } : {})}
            >
              Save Settings
            </s-button>
            <s-button type="button" onClick={() => setSettings(data.settings)}>
              Reset
            </s-button>
          </s-stack>
        </form>
      </s-section>

      <s-section heading="Point Names">
        <s-paragraph>
          Customize how points are displayed to customers.
        </s-paragraph>
        
        <s-stack direction="inline" gap="base">
          <s-text-field
            label="Point Name (Singular)"
            value={settings.pointNameSingular}
            onChange={(e) => handleInputChange("pointNameSingular", e.target.value)}
          />
          <s-text-field
            label="Point Name (Plural)"
            value={settings.pointNamePlural}
            onChange={(e) => handleInputChange("pointNamePlural", e.target.value)}
          />
        </s-stack>
      </s-section>

      <s-section heading="How Points Work">
        <s-unordered-list>
          <s-list-item><strong>Purchase Points:</strong> Customers earn {settings.pointsPerCurrency} {settings.pointNamePlural.toLowerCase()} for every ₹1 spent</s-list-item>
          <s-list-item><strong>Signup Bonus:</strong> New customers get {settings.signupBonus} {settings.pointNamePlural.toLowerCase()} when they create an account</s-list-item>
          <s-list-item><strong>First Purchase:</strong> First-time buyers get an extra {settings.firstPurchaseBonus} {settings.pointNamePlural.toLowerCase()}</s-list-item>
          <s-list-item><strong>Prepaid Bonus:</strong> UPI/Card payments get an extra {settings.prepaidBonus} {settings.pointNamePlural.toLowerCase()}</s-list-item>
          {settings.pointsExpireMonths && (
            <s-list-item><strong>Expiry:</strong> {settings.pointNamePlural} expire after {settings.pointsExpireMonths} months</s-list-item>
          )}
        </s-unordered-list>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};