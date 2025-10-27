import { useState } from "react";
import type { LoaderFunctionArgs, HeadersFunction } from "react-router";
import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { boundary } from "@shopify/shopify-app-react-router/server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  const url = new URL(request.url);
  const search = url.searchParams.get("search") || "";
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  // Get customers with search
  const whereClause = {
    shop: session.shop,
    ...(search && {
      OR: [
        { email: { contains: search, mode: "insensitive" as const } },
        { customerId: { contains: search } }
      ]
    })
  };

  const [customers, totalCount] = await Promise.all([
    db.loyaltyCustomer.findMany({
      where: whereClause,
      orderBy: { pointsBalance: 'desc' },
      skip: offset,
      take: limit,
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 3
        },
        redemptions: {
          orderBy: { createdAt: 'desc' },
          take: 3
        }
      }
    }),
    db.loyaltyCustomer.count({ where: whereClause })
  ]);

  const totalPages = Math.ceil(totalCount / limit);

  return { 
    shop: session.shop,
    customers,
    totalCount,
    totalPages,
    currentPage: page,
    search
  };
};

export default function Customers() {
  const data = useLoaderData<typeof loader>();
  const [searchTerm, setSearchTerm] = useState(data.search);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const url = new URL(window.location.href);
    if (searchTerm) {
      url.searchParams.set("search", searchTerm);
    } else {
      url.searchParams.delete("search");
    }
    url.searchParams.delete("page"); // Reset to first page
    window.location.href = url.toString();
  };

  const handlePageChange = (page: number) => {
    const url = new URL(window.location.href);
    url.searchParams.set("page", page.toString());
    window.location.href = url.toString();
  };

  return (
    <s-page heading="Customer Management">
      <s-button slot="primary-action" onClick={() => window.history.back()}>
        Back to Dashboard
      </s-button>

      <s-section heading="Customer Search">
        <form onSubmit={handleSearch}>
          <s-stack direction="inline" gap="base">
            <s-text-field
              label="Search Customers"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by email or customer ID..."
            />
            <s-button type="submit">Search</s-button>
            {data.search && (
              <s-button onClick={() => {
                setSearchTerm("");
                window.location.href = "/app/customers";
              }}>
                Clear
              </s-button>
            )}
          </s-stack>
        </form>
      </s-section>

      <s-section heading={`Customers (${data.totalCount} total)`}>
        {data.customers.length > 0 ? (
          <s-stack direction="block" gap="base">
            {data.customers.map(customer => (
              <s-box key={customer.id} padding="base" borderWidth="base" borderRadius="base">
                <s-stack direction="inline" gap="base" align="space-between">
                  <s-stack direction="block" gap="tight">
                    <s-text variant="headingSm">
                      {customer.email || `Customer ${customer.customerId}`}
                    </s-text>
                    <s-text>ID: {customer.customerId}</s-text>
                    <s-text>Phone: {customer.phone || "Not provided"}</s-text>
                    <s-text variant="headingMd" tone="success">
                      {customer.pointsBalance} Points
                    </s-text>
                  </s-stack>
                  
                  <s-stack direction="block" gap="tight">
                    <s-text variant="bodySm">Recent Activity:</s-text>
                    {customer.transactions.length > 0 ? (
                      customer.transactions.map(txn => (
                        <s-text key={txn.id} variant="bodySm">
                          {txn.type} {txn.points} pts - {txn.status}
                        </s-text>
                      ))
                    ) : (
                      <s-text variant="bodySm" tone="subdued">No recent activity</s-text>
                    )}
                  </s-stack>

                  <s-stack direction="block" gap="tight">
                    <s-text variant="bodySm">Recent Redemptions:</s-text>
                    {customer.redemptions.length > 0 ? (
                      customer.redemptions.map(redemption => (
                        <s-text key={redemption.id} variant="bodySm">
                          {redemption.pointsSpent} pts → {redemption.code}
                        </s-text>
                      ))
                    ) : (
                      <s-text variant="bodySm" tone="subdued">No redemptions</s-text>
                    )}
                  </s-stack>
                </s-stack>
              </s-box>
            ))}
          </s-stack>
        ) : (
          <s-box padding="base" borderWidth="base" borderRadius="base" background="subdued">
            <s-text>
              {data.search ? "No customers found matching your search." : "No customers have earned points yet."}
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

      <s-section heading="Customer Insights">
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text variant="headingSm">Total Customers</s-text>
            <s-text variant="headingLg">{data.totalCount}</s-text>
          </s-box>
          
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-text variant="headingSm">Top Customer</s-text>
            <s-text variant="headingLg">
              {data.customers.length > 0 ? `${data.customers[0].pointsBalance} pts` : "N/A"}
            </s-text>
          </s-box>
        </s-stack>
      </s-section>

      <s-section heading="How to Test">
        <s-unordered-list>
          <s-list-item>Create customers in your Shopify store</s-list-item>
          <s-list-item>Place orders to earn points</s-list-item>
          <s-list-item>Customers will appear here with their point balances</s-list-item>
          <s-list-item>Use the search to find specific customers</s-list-item>
          <s-list-item>View recent activity and redemptions for each customer</s-list-item>
        </s-unordered-list>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
