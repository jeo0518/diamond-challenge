-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'AUTHORIZED', 'PAID', 'RELEASED');

-- AlterTable
ALTER TABLE "Restaurant" ADD COLUMN     "acceptsOnlinePayment" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "stripeAccountId" TEXT,
ADD COLUMN     "stripeChargesEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "GroupOrder" ADD COLUMN     "paymentStatus" "PaymentStatus",
ADD COLUMN     "stripeCheckoutSessionId" TEXT,
ADD COLUMN     "stripePaymentIntentId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Restaurant_stripeAccountId_key" ON "Restaurant"("stripeAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "GroupOrder_stripeCheckoutSessionId_key" ON "GroupOrder"("stripeCheckoutSessionId");

