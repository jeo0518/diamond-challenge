-- AlterTable
ALTER TABLE "GroupOrder" ADD COLUMN "paymentStatus" TEXT;
ALTER TABLE "GroupOrder" ADD COLUMN "stripeCheckoutSessionId" TEXT;
ALTER TABLE "GroupOrder" ADD COLUMN "stripePaymentIntentId" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Restaurant" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "cuisine" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "phone" TEXT NOT NULL,
    "hours" TEXT,
    "imageUrl" TEXT,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "approvedAt" DATETIME,
    "stripeAccountId" TEXT,
    "stripeChargesEnabled" BOOLEAN NOT NULL DEFAULT false,
    "acceptsOnlinePayment" BOOLEAN NOT NULL DEFAULT false,
    "acceptsGroupOrders" BOOLEAN NOT NULL DEFAULT true,
    "minGroupSize" INTEGER NOT NULL DEFAULT 10,
    "maxGroupSize" INTEGER,
    "maxParticipants" INTEGER,
    "leadTimeHours" INTEGER NOT NULL DEFAULT 24,
    "allowsPickup" BOOLEAN NOT NULL DEFAULT true,
    "allowsDelivery" BOOLEAN NOT NULL DEFAULT false,
    "deliveryRadiusMiles" REAL,
    "deliveryFee" INTEGER,
    "serviceFee" INTEGER,
    "organizerNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Restaurant_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Restaurant" ("acceptsGroupOrders", "address", "allowsDelivery", "allowsPickup", "approvedAt", "createdAt", "cuisine", "deliveryFee", "deliveryRadiusMiles", "description", "hours", "id", "imageUrl", "isApproved", "isSample", "lat", "leadTimeHours", "lng", "maxGroupSize", "maxParticipants", "minGroupSize", "name", "organizerNotes", "ownerId", "phone", "serviceFee") SELECT "acceptsGroupOrders", "address", "allowsDelivery", "allowsPickup", "approvedAt", "createdAt", "cuisine", "deliveryFee", "deliveryRadiusMiles", "description", "hours", "id", "imageUrl", "isApproved", "isSample", "lat", "leadTimeHours", "lng", "maxGroupSize", "maxParticipants", "minGroupSize", "name", "organizerNotes", "ownerId", "phone", "serviceFee" FROM "Restaurant";
DROP TABLE "Restaurant";
ALTER TABLE "new_Restaurant" RENAME TO "Restaurant";
CREATE UNIQUE INDEX "Restaurant_stripeAccountId_key" ON "Restaurant"("stripeAccountId");
CREATE INDEX "Restaurant_ownerId_idx" ON "Restaurant"("ownerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "GroupOrder_stripeCheckoutSessionId_key" ON "GroupOrder"("stripeCheckoutSessionId");

