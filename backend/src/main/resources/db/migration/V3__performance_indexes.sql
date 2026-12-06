-- Milestone 4: indexes for the columns the app filters and joins on most.
-- Columns that already start a UNIQUE constraint (for example votes.poll_id) are not repeated here.
-- IF NOT EXISTS makes the script safe to run on a database that already has some of them.

CREATE INDEX IF NOT EXISTS idx_votes_user               ON votes (user_id);
CREATE INDEX IF NOT EXISTS idx_participations_user      ON poll_participations (user_id);
CREATE INDEX IF NOT EXISTS idx_poll_options_poll        ON poll_options (poll_id);
CREATE INDEX IF NOT EXISTS idx_polls_status_closes      ON polls (status, closes_at);
CREATE INDEX IF NOT EXISTS idx_polls_created_by         ON polls (created_by);
CREATE INDEX IF NOT EXISTS idx_saved_decisions_decision ON saved_decisions (decision_id);
CREATE INDEX IF NOT EXISTS idx_community_members_user   ON community_members (user_id);
CREATE INDEX IF NOT EXISTS idx_comments_author          ON comments (author_id);
CREATE INDEX IF NOT EXISTS idx_comment_reports_status   ON comment_reports (status, created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_created    ON notifications (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_option_scores_criterion  ON option_scores (criterion_id);
CREATE INDEX IF NOT EXISTS idx_pros_cons_option         ON option_pros_cons (option_id);
CREATE INDEX IF NOT EXISTS idx_invitations_invitee      ON decision_invitations (invitee_id);
CREATE INDEX IF NOT EXISTS idx_attachments_decision     ON attachments (decision_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user      ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_pwreset_tokens_user      ON password_reset_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_decisions_visibility     ON decisions (visibility, status);
CREATE INDEX IF NOT EXISTS idx_decisions_created        ON decisions (created_at);
CREATE INDEX IF NOT EXISTS idx_audit_created            ON audit_logs (created_at);
