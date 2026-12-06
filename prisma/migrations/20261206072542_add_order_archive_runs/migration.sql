-- CreateTable
CREATE TABLE "order_archive_runs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "branch_id" UUID NOT NULL,
    "cutoff_week" DATE NOT NULL,
    "orders_archived" INTEGER NOT NULL DEFAULT 0,
    "ran_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_archive_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_archive_runs_cutoff_week_idx" ON "order_archive_runs"("cutoff_week");

-- CreateIndex
CREATE UNIQUE INDEX "order_archive_runs_branch_id_cutoff_week_key" ON "order_archive_runs"("branch_id", "cutoff_week");
