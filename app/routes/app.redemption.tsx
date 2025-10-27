import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs, HeadersFunction } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { boundary } from "@shopify/shopify-app-react-router/server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  // Get loyalty tiers for this shop
  const tiers = await db.loyaltyTier.findMany({ 
    where: { shop: session.shop },
    orderBy: { points: 'asc' }
  });

  return { 
    shop: session.shop,
    tiers
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  const formData = await request.formData();
  const action = formData.get("action") as string;

  if (action === "create") {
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

  if (action === "update") {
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

  if (action === "delete") {
    const tierId = formData.get("tierId") as string;
    await db.loyaltyTier.delete({ where: { id: tierId } });
    return { success: true, message: "Redemption tier deleted successfully!" };
  }

  return { success: false, message: "Invalid action" };
};

export default function Redemption() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const shopify = useAppBridge();

  const [showForm, setShowForm] = useState(false);
  const [editingTier, setEditingTier] = useState<any>(null);
  const [formData, setFormData] = useState({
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
        setShowForm(false);
        setEditingTier(null);
        setFormData({ name: "", points: 0, discountType: "FLAT", discountValue: 0, productVariantId: "" });
      }
    }
  }, [fetcher.data?.message, shopify]);

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submitData = new FormData();
    submitData.append("action", editingTier ? "update" : "create");
    if (editingTier) submitData.append("tierId", editingTier.id);
    Object.entries(formData).forEach(([key, value]) => {
      submitData.append(key, value?.toString() || "");
    });
    fetcher.submit(submitData, { method: "POST" });
  };

  const handleEdit = (tier: any) => {
    setEditingTier(tier);
    setFormData({
      name: tier.name,
      points: tier.points,
      discountType: tier.discountType,
      discountValue: tier.discountValue,
      productVariantId: tier.productVariantId || ""
    });
    setShowForm(true);
  };

  const handleDelete = (tierId: string) => {
    if (confirm("Are you sure you want to delete this redemption tier?")) {
      const submitData = new FormData();
      submitData.append("action", "delete");
      submitData.append("tierId", tierId);
      fetcher.submit(submitData, { method: "POST" });
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingTier(null);
    setFormData({ name: "", points: 0, discountType: "FLAT", discountValue: 0, productVariantId: "" });
  };

  return (
    <s-page heading="Redemption Settings">
      <s-button slot="primary-action" onClick={() => window.history.back()}>
        Back to Dashboard
      </s-button>

      <s-section heading="Navigation">
        <s-stack direction="inline" gap="base">
          <s-button href="/app">Dashboard</s-button>
          <s-button href="/app/points">Points Engine</s-button>
          <s-button href="/app/redemption" variant="primary">Redemption</s-button>
          <s-button href="/app/customers">Customers</s-button>
          <s-button href="/app/transactions">Transactions</s-button>
          <s-button href="/app/settings">Settings</s-button>
        </s-stack>
      </s-section>

      <s-section heading="Redemption Tiers">
        <s-paragraph>
          Configure how customers can redeem their loyalty points for discounts.
        </s-paragraph>
        
        <s-stack direction="inline" gap="base">
          <s-button 
            variant="primary" 
            onClick={() => setShowForm(true)}
            disabled={showForm}
          >
            Add New Tier
          </s-button>
        </s-stack>

        {showForm && (
          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text>{editingTier ? "Edit Tier" : "Add New Tier"}</s-text>
            
            <form onSubmit={handleSubmit}>
              <s-stack direction="block" gap="base">
                <s-text-field
                  label="Tier Name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  required
                />

                <s-text-field
                  label="Points Required"
                  value={formData.points.toString()}
                  onChange={(e) => handleInputChange("points", parseInt(e.target.value) || 0)}
                  type="number"
                  min="1"
                  required
                />

                <s-select
                  label="Discount Type"
                  value={formData.discountType}
                  onChange={(e) => handleInputChange("discountType", e.target.value)}
                >
                  <option value="FLAT">Flat Amount (₹)</option>
                  <option value="PERCENT">Percentage (%)</option>
                </s-select>

                <s-text-field
                  label={formData.discountType === "FLAT" ? "Discount Amount (₹)" : "Discount Percentage (%)"}
                  value={formData.discountValue.toString()}
                  onChange={(e) => handleInputChange("discountValue", parseInt(e.target.value) || 0)}
                  type="number"
                  min="1"
                  max={formData.discountType === "PERCENT" ? 100 : undefined}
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
                <s-button type="button" onClick={resetForm}>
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
                    <s-button onClick={() => handleEdit(tier)}>
                      Edit
                    </s-button>
                    <s-button variant="secondary" onClick={() => handleDelete(tier.id)}>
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

      <s-section heading="How Redemption Works">
        <s-unordered-list>
          <s-list-item>Customers can redeem points for discount codes</s-list-item>
          <s-list-item>Each tier creates a unique, single-use discount code</s-list-item>
          <s-list-item>Discount codes expire after 30 days</s-list-item>
          <s-list-item>Points are deducted from customer balance when redeemed</s-list-item>
          <s-list-item>All redemptions are tracked in transaction history</s-list-item>
        </s-unordered-list>
      </s-section>

      <s-section heading="API Endpoints">
        <s-paragraph>
          Use these endpoints to integrate redemption with your storefront:
        </s-paragraph>
        <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
          <s-text><strong>GET</strong> /api/loyalty/balance?customerId=123 - Get customer balance and available tiers</s-text>
          <s-text><strong>POST</strong> /api/loyalty/redeem - Redeem points for discount code</s-text>
          <s-text><strong>GET</strong> /api/loyalty/redemptions?customerId=123 - Get redemption history</s-text>
        </s-box>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};