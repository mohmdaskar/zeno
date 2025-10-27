import { useState } from "react";
import type { LoaderFunctionArgs, HeadersFunction } from "react-router";
import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { boundary } from "@shopify/shopify-app-react-router/server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  const url = new URL(request.url);
  const filter = url.searchParams.get("filter") || "all";
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  // Build where clause based on filter
  const whereClause: any = { shop: session.shop };
  if (filter !== "all") {
    whereClause.type = filter;
  }

  const [transactions, totalCount] = await Promise.all([
    db.loyaltyTransaction.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
      include: {
        customer: true
      }
    }),
    db.loyaltyTransaction.count({ where: whereClause })
  ]);

  const totalPages = Math.ceil(totalCount / limit);

  // Get transaction type counts for filter buttons
  const typeCounts = await db.loyaltyTransaction.groupBy({
    by: ['type'],
    where: { shop: session.shop },
    _count: { type: true }
  });

  return { 
    shop: session.shop,
    transactions,
    totalCount,
    totalPages,
    currentPage: page,
    filter,
    typeCounts
  };
};

export default function Transactions() {
  const data = useLoaderData<typeof loader>();

  const handleFilterChange = (filter: string) => {
    const url = new URL(window.location.href);
    if (filter === "all") {
      url.searchParams.delete("filter");
    } else {
      url.searchParams.set("filter", filter);
    }
    url.searchParams.delete("page"); // Reset to first page
    window.location.href = url.toString();
  };

  const handlePageChange = (page: number) => {
    const url = new URL(window.location.href);
    url.searchParams.set("page", page.toString());
    window.location.href = url.toString();
  };

  const getTypeCount = (type: string) => {
    const count = data.typeCounts.find(tc => tc.type === type);
    return count?._count.type || 0;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE": return "success";
      case "PENDING": return "warning";
      case "REVERSED": return "critical";
      default: return "subdued";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "EARN": return "success";
      case "REDEEM": return "info";
      case "BONUS": return "warning";
      case "REVERSAL": return "critical";
      default: return "subdued";
    }
  };

  return (
    <s-page heading="Transaction History">
      <s-button slot="primary-action" onClick={() => window.history.back()}>
        Back to Dashboard
      </s-button>

      <s-section heading="Transaction Filters">
        <s-stack direction="inline" gap="tight">
          <s-button 
            variant={data.filter === "all" ? "primary" : "secondary"}
            onClick={() => handleFilterChange("all")}
          >
            All ({data.totalCount})
          </s-button>
          <s-button 
            variant={data.filter === "EARN" ? "primary" : "secondary"}
            onClick={() => handleFilterChange("EARN")}
          >
            Earned ({getTypeCount("EARN")})
          </s-button>
          <s-button 
            variant={data.filter === "REDEEM" ? "primary" : "secondary"}
            onClick={() => handleFilterChange("REDEEM")}
          >
            Redeemed ({getTypeCount("REDEEM")})
          </s-button>
          <s-button 
            variant={data.filter === "BONUS" ? "primary" : "secondary"}
            onClick={() => handleFilterChange("BONUS")}
          >
            Bonus ({getTypeCount("BONUS")})
          </s-button>
          <s-button 
            variant={data.filter === "REVERSAL" ? "primary" : "secondary"}
            onClick={() => handleFilterChange("REVERSAL")}
          >
            Reversed ({getTypeCount("REVERSAL")})
          </s-button>
        </s-stack>
      </s-section>

      <s-section heading={`Transactions (${data.totalCount} total)`}>
        {data.transactions.length > 0 ? (
          <s-stack direction="block" gap="base">
            {data.transactions.map(transaction => (
              <s-box key={transaction.id} padding="base" borderWidth="base" borderRadius="base">
                <s-stack direction="inline" gap="base" align="space-between">
                  <s-stack direction="block" gap="tight">
                    <s-text variant="headingSm">
                      {transaction.customer?.email || `Customer ${transaction.customerId}`}
                    </s-text>
                    <s-text variant="bodySm">ID: {transaction.customerId}</s-text>
                    <s-text variant="bodySm">Order: {transaction.orderId || "N/A"}</s-text>
                  </s-stack>

                  <s-stack direction="block" gap="tight" align="center">
                    <s-text 
                      variant="headingMd" 
                      tone={transaction.type === "EARN" || transaction.type === "BONUS" ? "success" : "critical"}
                    >
                      {transaction.type === "EARN" || transaction.type === "BONUS" ? "+" : "-"}{transaction.points}
                    </s-text>
                    <s-text variant="bodySm">{transaction.points} points</s-text>
                  </s-stack>

                  <s-stack direction="block" gap="tight" align="center">
                    <s-text 
                      variant="bodySm" 
                      tone={getTypeColor(transaction.type)}
                    >
                      {transaction.type}
                    </s-text>
                    <s-text 
                      variant="bodySm" 
                      tone={getStatusColor(transaction.status)}
                    >
                      {transaction.status}
                    </s-text>
                  </s-stack>

                  <s-stack direction="block" gap="tight" align="end">
                    <s-text variant="bodySm">{transaction.reason}</s-text>
                    <s-text variant="bodySm" tone="subdued">
                      {new Date(transaction.createdAt).toLocaleString()}
                    </s-text>
                    {transaction.activatedAt && (
                      <s-text variant="bodySm" tone="subdued">
                        Activated: {new Date(transaction.activatedAt).toLocaleString()}
                      </s-text>
                    )}
                  </s-stack>
                </s-stack>
              </s-box>
            ))}
          </s-stack>
        ) : (
          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text>
              {data.filter === "all" ? "No transactions yet." : `No ${data.filter.toLowerCase()} transactions found.`}
            </s-text>
          </s-box>
        )}

        {/* Pagination */}
        {data.totalPages > 1 && (
          <s-stack direction="inline" gap="tight" align="center" style="margin-top: 1rem;">
            <s-button 
              disabled={data.currentPage === 1}
              onClick={() => handlePageChange(data.currentPage - 1)}
            >
              Previous
            </s-button>
            
            <s-text>
              Page {data.currentPage} of {data.totalPages}
            </s-text>
            
            <s-button 
              disabled={data.currentPage === data.totalPages}
              onClick={() => handlePageChange(data.currentPage + 1)}
            >
              Next
            </s-button>
          </s-stack>
        )}
      </s-section>

      <s-section heading="Transaction Types">
        <s-unordered-list>
          <s-list-item><strong>EARN:</strong> Points earned from purchases</s-list-item>
          <s-list-item><strong>REDEEM:</strong> Points redeemed for discount codes</s-list-item>
          <s-list-item><strong>BONUS:</strong> Bonus points (signup, first purchase, prepaid)</s-list-item>
          <s-list-item><strong>REVERSAL:</strong> Points reversed due to refunds/cancellations</s-list-item>
        </s-unordered-list>
      </s-section>

      <s-section heading="Transaction Status">
        <s-unordered-list>
          <s-list-item><strong>PENDING:</strong> Points earned but not yet activated (awaiting fulfillment)</s-list-item>
          <s-list-item><strong>ACTIVE:</strong> Points available for redemption</s-list-item>
          <s-list-item><strong>REVERSED:</strong> Points reversed due to refunds or cancellations</s-list-item>
        </s-unordered-list>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
