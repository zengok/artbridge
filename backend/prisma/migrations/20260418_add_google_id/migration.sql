-- AlterTable
ALTER TABLE "User" ADD COLUMN "googleId" VARCHAR(100);

-- CreateIndex
CREATE UNIQUE INDEX "User_googleId_key" ON "User"("googleId");
