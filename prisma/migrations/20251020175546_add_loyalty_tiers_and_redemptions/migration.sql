-- CreateTable
CREATE TABLE "LoyaltyTier" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "discountType" TEXT NOT NULL,
    "discountValue" INTEGER,
    "productVariantId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "LoyaltyTier_shop_fkey" FOREIGN KEY ("shop") REFERENCES "LoyaltySettings" ("shop") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LoyaltyRedemption" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "pointsSpent" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "value" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LoyaltyRedemption_shop_customerId_fkey" FOREIGN KEY ("shop", "customerId") REFERENCES "LoyaltyCustomer" ("shop", "customerId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "LoyaltyTier_shop_idx" ON "LoyaltyTier"("shop");

-- CreateIndex
CREATE INDEX "LoyaltyRedemption_shop_customerId_idx" ON "LoyaltyRedemption"("shop", "customerId");
