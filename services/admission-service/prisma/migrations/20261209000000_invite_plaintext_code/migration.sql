-- Stores the raw invite code so organizers can reopen the share link.
-- Old rows stay NULL: the hash cannot be reversed.
ALTER TABLE "EventInvite" ADD COLUMN "code" TEXT;
