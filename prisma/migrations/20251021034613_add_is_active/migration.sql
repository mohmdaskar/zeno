-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_LoyaltySettings" (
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
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_LoyaltySettings" ("createdAt", "currencyCode", "firstPurchaseBonus", "id", "pointNamePlural", "pointNameSingular", "pointsExpireMonths", "pointsPerCurrency", "prepaidBonus", "shop", "signupBonus", "updatedAt") SELECT "createdAt", "currencyCode", "firstPurchaseBonus", "id", "pointNamePlural", "pointNameSingular", "pointsExpireMonths", "pointsPerCurrency", "prepaidBonus", "shop", "signupBonus", "updatedAt" FROM "LoyaltySettings";
DROP TABLE "LoyaltySettings";
ALTER TABLE "new_LoyaltySettings" RENAME TO "LoyaltySettings";
CREATE UNIQUE INDEX "LoyaltySettings_shop_key" ON "LoyaltySettings"("shop");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
