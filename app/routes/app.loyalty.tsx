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
        isActive: true,
      },
    });
  }

  // Get loyalty tiers for this shop
  const tiers = await db.loyaltyTier.findMany({ 
    where: { shop: session.shop },
    orderBy: { points: 'asc' }
  });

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
    tiers,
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
      pointsPerCurrency: parseFloat(formData.get("pointsPerCurrency") as string),
      signupBonus: parseInt(formData.get("signupBonus") as string),
      firstPurchaseBonus: parseInt(formData.get("firstPurchaseBonus") as string),
      prepaidBonus: parseInt(formData.get("prepaidBonus") as string),
      pointsExpireMonths: formData.get("pointsExpireMonths") ? parseInt(formData.get("pointsExpireMonths") as string) : null,
      pointNameSingular: formData.get("pointNameSingular") as string,
      pointNamePlural: formData.get("pointNamePlural") as string,
      isActive: formData.get("isActive") === "true",
    };

    await db.loyaltySettings.update({
      where: { shop: session.shop },
      data: settingsData
    });
    return { success: true, message: "Program settings updated successfully!" };
  }

  if (action === "createTier") {
    const tierData = {
      shop: session.shop,
      name: formData.get("name") as string,
      points: parseInt(formData.get("points") as string),
      discountType: formData.get("discountType") as "FLAT" | "PERCENT",
      discountValue: parseInt(formData.get("discountValue") as string),
      productVariantId: formData.get("productVariantId") as string || null,
    };

    await db.loyaltyTier.create({ data: tierData });
    return { success: true, message: "Redemption tier created successfully!" };
  }

  if (action === "updateTier") {
    const tierId = formData.get("tierId") as string;
    const tierData = {
      name: formData.get("name") as string,
      points: parseInt(formData.get("points") as string),
      discountType: formData.get("discountType") as "FLAT" | "PERCENT",
      discountValue: parseInt(formData.get("discountValue") as string),
      productVariantId: formData.get("productVariantId") as string || null,
    };

    await db.loyaltyTier.update({
      where: { id: tierId },
      data: tierData
    });
    return { success: true, message: "Redemption tier updated successfully!" };
  }

  if (action === "deleteTier") {
    const tierId = formData.get("tierId") as string;
    await db.loyaltyTier.delete({ where: { id: tierId } });
    return { success: true, message: "Redemption tier deleted successfully!" };
  }

  return { success: false, message: "Invalid action" };
};

export default function Programs() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const shopify = useAppBridge();

  const [activeTab, setActiveTab] = useState("earn");
  const [settings, setSettings] = useState(data.settings);
  const [showTierForm, setShowTierForm] = useState(false);
  const [editingTier, setEditingTier] = useState<any>(null);
  const [tierForm, setTierForm] = useState({
    name: "",
    points: 0,
    discountType: "FLAT" as "FLAT" | "PERCENT",
    discountValue: 0,
    productVariantId: ""
  });

  const isLoading = fetcher.state === "submitting";

  useEffect(() => {
    if (fetcher.data?.message) {
      shopify.toast.show(fetcher.data.message);
      if (fetcher.data.success) {
        setShowTierForm(false);
        setEditingTier(null);
        setTierForm({ name: "", points: 0, discountType: "FLAT", discountValue: 0, productVariantId: "" });
      }
    }
  }, [fetcher.data?.message, shopify]);

  const handleSettingsChange = (field: string, value: string | number | boolean) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleTierChange = (field: string, value: string | number) => {
    setTierForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("action", "updateSettings");
    Object.entries(settings).forEach(([key, value]) => {
      formData.append(key, value?.toString() || "");
    });
    fetcher.submit(formData, { method: "POST" });
  };

  const handleTierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("action", editingTier ? "updateTier" : "createTier");
    if (editingTier) formData.append("tierId", editingTier.id);
    Object.entries(tierForm).forEach(([key, value]) => {
      formData.append(key, value?.toString() || "");
    });
    fetcher.submit(formData, { method: "POST" });
  };

  const handleEditTier = (tier: any) => {
    setEditingTier(tier);
    setTierForm({
      name: tier.name,
      points: tier.points,
      discountType: tier.discountType,
      discountValue: tier.discountValue,
      productVariantId: tier.productVariantId || ""
    });
    setShowTierForm(true);
  };

  const handleDeleteTier = (tierId: string) => {
    if (confirm("Are you sure you want to delete this redemption tier?")) {
      const formData = new FormData();
      formData.append("action", "deleteTier");
      formData.append("tierId", tierId);
      fetcher.submit(formData, { method: "POST" });
    }
  };

  return (
    <s-page heading="Loyalty Programs">
      <s-button slot="primary-action" onClick={() => window.history.back()}>
        Back
      </s-button>

      {/* Program Status */}
      <s-section heading="Program Status">
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text><strong>Program Status</strong></s-text>
            <s-text>{settings.isActive ? "🟢 Active" : "🔴 Inactive"}</s-text>
          </s-box>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text><strong>Total Customers</strong></s-text>
            <s-text>{data.stats.customerCount}</s-text>
          </s-box>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text><strong>Points Issued</strong></s-text>
            <s-text>{data.stats.totalPoints}</s-text>
          </s-box>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text><strong>Redemptions</strong></s-text>
            <s-text>{data.stats.redemptionCount}</s-text>
          </s-box>
        </s-stack>
      </s-section>

      {/* Tab Navigation */}
      <s-section heading="Program Configuration">
        <s-stack direction="inline" gap="base">
          <s-button 
            onClick={() => setActiveTab("earn")}
            variant={activeTab === "earn" ? "primary" : "secondary"}
          >
            Point Earning
          </s-button>
          <s-button 
            onClick={() => setActiveTab("redeem")}
            variant={activeTab === "redeem" ? "primary" : "secondary"}
          >
            Point Redemption
          </s-button>
          <s-button 
            onClick={() => setActiveTab("naming")}
            variant={activeTab === "naming" ? "primary" : "secondary"}
          >
            Point Naming
          </s-button>
          <s-button 
            onClick={() => setActiveTab("activation")}
            variant={activeTab === "activation" ? "primary" : "secondary"}
          >
            Activation
          </s-button>
        </s-stack>
      </s-section>

      {/* Point Earning Tab */}
      {activeTab === "earn" && (
        <s-section heading="Point Earning Rules">
          <s-paragraph>
            Configure how customers earn loyalty points in your store.
          </s-paragraph>
          
          <form onSubmit={handleSettingsSubmit}>
            <s-stack direction="block" gap="base">
              <s-text-field
                label="Points per ₹1 spent"
                value={settings.pointsPerCurrency.toString()}
                onChange={(e) => handleSettingsChange("pointsPerCurrency", parseFloat(e.target.value) || 0)}
              />

              <s-text-field
                label="Signup Bonus Points"
                value={settings.signupBonus.toString()}
                onChange={(e) => handleSettingsChange("signupBonus", parseInt(e.target.value) || 0)}
              />

              <s-text-field
                label="First Purchase Bonus"
                value={settings.firstPurchaseBonus.toString()}
                onChange={(e) => handleSettingsChange("firstPurchaseBonus", parseInt(e.target.value) || 0)}
              />

              <s-text-field
                label="Prepaid Order Bonus"
                value={settings.prepaidBonus.toString()}
                onChange={(e) => handleSettingsChange("prepaidBonus", parseInt(e.target.value) || 0)}
              />

              <s-text-field
                label="Points Expire After (months)"
                value={settings.pointsExpireMonths?.toString() || ""}
                onChange={(e) => handleSettingsChange("pointsExpireMonths", e.target.value ? parseInt(e.target.value) : null)}
              />
            </s-stack>

            <s-stack direction="inline" gap="base">
              <s-button 
                type="submit" 
                variant="primary"
                {...(isLoading ? { loading: true } : {})}
              >
                Save Earning Rules
              </s-button>
            </s-stack>
          </form>
        </s-section>
      )}

      {/* Point Redemption Tab */}
      {activeTab === "redeem" && (
        <s-section heading="Point Redemption Tiers">
          <s-paragraph>
            Configure how customers can redeem their loyalty points for discounts.
          </s-paragraph>
          
          <s-stack direction="inline" gap="base">
            <s-button 
              variant="primary" 
              onClick={() => setShowTierForm(true)}
              disabled={showTierForm}
            >
              Add New Tier
            </s-button>
          </s-stack>

          {showTierForm && (
            <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
              <s-text>{editingTier ? "Edit Tier" : "Add New Tier"}</s-text>
              
              <form onSubmit={handleTierSubmit}>
                <s-stack direction="block" gap="base">
                  <s-text-field
                    label="Tier Name"
                    value={tierForm.name}
                    onChange={(e) => handleTierChange("name", e.target.value)}
                    required
                  />

                  <s-text-field
                    label="Points Required"
                    value={tierForm.points.toString()}
                    onChange={(e) => handleTierChange("points", parseInt(e.target.value) || 0)}
                    required
                  />

                  <s-select
                    label="Discount Type"
                    value={tierForm.discountType}
                    onChange={(e) => handleTierChange("discountType", e.target.value)}
                  >
                    <option value="FLAT">Flat Amount (₹)</option>
                    <option value="PERCENT">Percentage (%)</option>
                  </s-select>

                  <s-text-field
                    label={tierForm.discountType === "FLAT" ? "Discount Amount (₹)" : "Discount Percentage (%)"}
                    value={tierForm.discountValue.toString()}
                    onChange={(e) => handleTierChange("discountValue", parseInt(e.target.value) || 0)}
                    required
                  />
                </s-stack>

                <s-stack direction="inline" gap="base">
                  <s-button 
                    type="submit" 
                    variant="primary"
                    {...(isLoading ? { loading: true } : {})}
                  >
                    {editingTier ? "Update Tier" : "Create Tier"}
                  </s-button>
                  <s-button type="button" onClick={() => {
                    setShowTierForm(false);
                    setEditingTier(null);
                    setTierForm({ name: "", points: 0, discountType: "FLAT", discountValue: 0, productVariantId: "" });
                  }}>
                    Cancel
                  </s-button>
                </s-stack>
              </form>
            </s-box>
          )}

          <s-stack direction="block" gap="base">
            {data.tiers.length > 0 ? (
              data.tiers.map(tier => (
                <s-box key={tier.id} padding="base" borderWidth="base" borderRadius="base">
                  <s-stack direction="inline" gap="base">
                    <s-stack direction="block" gap="tight">
                      <s-text>{tier.name}</s-text>
                      <s-text>
                        {tier.points} points → {tier.discountType === "FLAT" ? "₹" : ""}{tier.discountValue}{tier.discountType === "PERCENT" ? "%" : ""} off
                      </s-text>
                    </s-stack>
                    <s-stack direction="inline" gap="tight">
                      <s-button onClick={() => handleEditTier(tier)}>
                        Edit
                      </s-button>
                      <s-button variant="secondary" onClick={() => handleDeleteTier(tier.id)}>
                        Delete
                      </s-button>
                    </s-stack>
                  </s-stack>
                </s-box>
              ))
            ) : (
              <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
                <s-text>No redemption tiers created yet. Add your first tier to get started!</s-text>
              </s-box>
            )}
          </s-stack>
        </s-section>
      )}

      {/* Point Naming Tab */}
      {activeTab === "naming" && (
        <s-section heading="Point Naming">
          <s-paragraph>
            Customize how points are displayed to customers.
          </s-paragraph>
          
          <form onSubmit={handleSettingsSubmit}>
            <s-stack direction="inline" gap="base">
              <s-text-field
                label="Point Name (Singular)"
                value={settings.pointNameSingular}
                onChange={(e) => handleSettingsChange("pointNameSingular", e.target.value)}
                required
              />
              <s-text-field
                label="Point Name (Plural)"
                value={settings.pointNamePlural}
                onChange={(e) => handleSettingsChange("pointNamePlural", e.target.value)}
                required
              />
            </s-stack>

            <s-stack direction="inline" gap="base">
              <s-button 
                type="submit" 
                variant="primary"
                {...(isLoading ? { loading: true } : {})}
              >
                Save Point Names
              </s-button>
            </s-stack>
          </form>
        </s-section>
      )}

      {/* Activation Tab */}
      {activeTab === "activation" && (
        <s-section heading="Program Activation">
          <s-paragraph>
            Control whether the loyalty program is active or inactive.
          </s-paragraph>
          
          <form onSubmit={handleSettingsSubmit}>
            <s-stack direction="block" gap="base">
              <s-checkbox
                checked={settings.isActive}
                onChange={(e) => handleSettingsChange("isActive", e.target.checked)}
              >
                Enable Loyalty Program
              </s-checkbox>
              
              <s-text>
                When enabled, customers will earn and be able to redeem points. 
                When disabled, the program will be paused but existing data will be preserved.
              </s-text>
            </s-stack>

            <s-stack direction="inline" gap="base">
              <s-button 
                type="submit" 
                variant="primary"
                {...(isLoading ? { loading: true } : {})}
              >
                {settings.isActive ? "Deactivate Program" : "Activate Program"}
              </s-button>
            </s-stack>
          </form>
        </s-section>
      )}
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
