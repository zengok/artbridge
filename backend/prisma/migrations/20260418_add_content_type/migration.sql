-- Add contentType field to Post table
-- Distinguishes regular posts from Reels

ALTER TABLE "Post" ADD COLUMN IF NOT EXISTS "contentType" VARCHAR(20) NOT NULL DEFAULT 'POST';

-- Index for Reels feed queries
CREATE INDEX IF NOT EXISTS "Post_contentType_isActive_createdAt_idx"
  ON "Post" ("contentType", "isActive", "createdAt" DESC);

-- Add privacySettings field to User table (if not exists)
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "privacySettings" JSONB NOT NULL DEFAULT
  '{"isPrivateAccount": false, "requireFollowApproval": false, "whoCanMessage": "everyone", "showActivityStatus": true, "showReadReceipts": true, "allowTagging": true, "allowComments": "everyone", "showInSuggestions": true}';
