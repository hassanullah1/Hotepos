/*
  Warnings:

  - A unique constraint covering the columns `[qr_token]` on the table `branches` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "branches" ADD COLUMN     "qr_token" VARCHAR(32);

-- CreateIndex
CREATE UNIQUE INDEX "branches_qr_token_key" ON "branches"("qr_token");
