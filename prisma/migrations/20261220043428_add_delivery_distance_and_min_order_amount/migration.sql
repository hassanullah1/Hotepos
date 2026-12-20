-- AlterTable
ALTER TABLE "hotels" ADD COLUMN     "max_delivery_distance" DECIMAL(10,2) NOT NULL DEFAULT 10,
ADD COLUMN     "min_order_amount" DECIMAL(10,2) NOT NULL DEFAULT 200;
