-- CreateTable
CREATE TABLE "LoyaltyCustomer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "pointsBalance" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "LoyaltyTransaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reason" TEXT,
    "orderId" TEXT,
    "relatedTxnId" TEXT,
    "metadata" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activatedAt" DATETIME,
    CONSTRAINT "LoyaltyTransaction_shop_customerId_fkey" FOREIGN KEY ("shop", "customerId") REFERENCES "LoyaltyCustomer" ("shop", "customerId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LoyaltySettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "pointsPerCurrency" REAL NOT NULL DEFAULT 1,
    "currencyCode" TEXT NOT NULL DEFAULT 'INR',
    "signupBonus" INTEGER NOT NULL DEFAULT 0,
    "firstPurchaseBonus" INTEGER NOT NULL DEFAULT 0,
    "prepaidBonus" INTEGER NOT NULL DEFAULT 0,
    "pointsExpireMonths" INTEGER,
    "pointNameSingular" TEXT NOT NULL DEFAULT 'Point',
    "pointNamePlural" TEXT NOT NULL DEFAULT 'Points',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltyCustomer_shop_customerId_key" ON "LoyaltyCustomer"("shop", "customerId");

-- CreateIndex
CREATE INDEX "LoyaltyTransaction_shop_customerId_idx" ON "LoyaltyTransaction"("shop", "customerId");

-- CreateIndex
CREATE INDEX "LoyaltyTransaction_shop_orderId_idx" ON "LoyaltyTransaction"("shop", "orderId");

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltySettings_shop_key" ON "LoyaltySettings"("shop");
