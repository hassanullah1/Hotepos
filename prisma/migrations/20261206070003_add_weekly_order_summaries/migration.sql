-- CreateTable
CREATE TABLE "order_weekly_summaries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "branch_id" UUID NOT NULL,
    "week_start" DATE NOT NULL,
    "order_type" VARCHAR(20) NOT NULL,
    "source" VARCHAR(20) NOT NULL,
    "order_count" INTEGER NOT NULL DEFAULT 0,
    "closed_count" INTEGER NOT NULL DEFAULT 0,
    "cancelled_count" INTEGER NOT NULL DEFAULT 0,
    "rejected_count" INTEGER NOT NULL DEFAULT 0,
    "subtotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "discount_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "tax_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "service_charge" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "total_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "paid_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "archived_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_weekly_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_item_weekly_summaries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "branch_id" UUID NOT NULL,
    "menu_item_id" UUID NOT NULL,
    "week_start" DATE NOT NULL,
    "item_name" VARCHAR(150) NOT NULL,
    "quantity_sold" INTEGER NOT NULL DEFAULT 0,
    "revenue" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "order_count" INTEGER NOT NULL DEFAULT 0,
    "archived_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_item_weekly_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_weekly_summaries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "branch_id" UUID NOT NULL,
    "week_start" DATE NOT NULL,
    "method_name" VARCHAR(50) NOT NULL,
    "payments_count" INTEGER NOT NULL DEFAULT 0,
    "amount" DECIMAL(14,2) NOT NULL DEFAULT 0,

    CONSTRAINT "payment_weekly_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_weekly_summaries_branch_id_week_start_idx" ON "order_weekly_summaries"("branch_id", "week_start");

-- CreateIndex
CREATE UNIQUE INDEX "order_weekly_summaries_branch_id_week_start_order_type_sour_key" ON "order_weekly_summaries"("branch_id", "week_start", "order_type", "source");

-- CreateIndex
CREATE INDEX "order_item_weekly_summaries_branch_id_week_start_idx" ON "order_item_weekly_summaries"("branch_id", "week_start");

-- CreateIndex
CREATE UNIQUE INDEX "order_item_weekly_summaries_branch_id_menu_item_id_week_sta_key" ON "order_item_weekly_summaries"("branch_id", "menu_item_id", "week_start");

-- CreateIndex
CREATE INDEX "payment_weekly_summaries_branch_id_week_start_idx" ON "payment_weekly_summaries"("branch_id", "week_start");

-- CreateIndex
CREATE UNIQUE INDEX "payment_weekly_summaries_branch_id_week_start_method_name_key" ON "payment_weekly_summaries"("branch_id", "week_start", "method_name");
