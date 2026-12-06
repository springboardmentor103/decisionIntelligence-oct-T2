-- Milestone 4 (gaps found while checking the project document)
--  1. comments can be a plain comment, a suggestion, advice or an expert recommendation (module 6)
--  2. platform feedback stored in the database (module 6 / milestone 3 "feedback workflows")
--  3. community invitations (module 8 "community invitations"); decision_invitations already exists in V1

ALTER TABLE comments ADD COLUMN comment_type VARCHAR(30) NOT NULL DEFAULT 'COMMENT';

CREATE TABLE feedback (
    id          CHAR(36)      NOT NULL,
    user_id     CHAR(36)      NOT NULL,
    rating      INT           NOT NULL,
    category    VARCHAR(30)   NOT NULL,
    message     VARCHAR(2000) NOT NULL,
    status      VARCHAR(20)   NOT NULL DEFAULT 'NEW',
    admin_note  VARCHAR(1000),
    created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_feedback_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE community_invitations (
    id             CHAR(36)     NOT NULL,
    community_id   CHAR(36)     NOT NULL,
    invited_by     CHAR(36)     NOT NULL,
    invitee_id     CHAR(36),
    invitee_email  VARCHAR(255) NOT NULL,
    status         VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_community_invitations UNIQUE (community_id, invitee_email),
    CONSTRAINT fk_cinv_community FOREIGN KEY (community_id) REFERENCES communities (id) ON DELETE CASCADE,
    CONSTRAINT fk_cinv_inviter FOREIGN KEY (invited_by) REFERENCES users (id),
    CONSTRAINT fk_cinv_invitee FOREIGN KEY (invitee_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE INDEX idx_feedback_created ON feedback (created_at);
CREATE INDEX idx_feedback_user ON feedback (user_id);
CREATE INDEX idx_cinv_invitee ON community_invitations (invitee_id);
CREATE INDEX idx_comments_type ON comments (decision_id, comment_type);
