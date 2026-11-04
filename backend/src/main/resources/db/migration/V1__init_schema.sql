-- =====================================================================
-- DecisionHub schema. Portable across MySQL 8 and PostgreSQL 15+.
-- updated_at is maintained by the application (JPA auditing).
-- =====================================================================

-- ---------- Identity & access ----------
CREATE TABLE roles (
    id         CHAR(36)    NOT NULL,
    name       VARCHAR(30) NOT NULL,
    created_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_roles_name UNIQUE (name)
);

CREATE TABLE users (
    id            CHAR(36)     NOT NULL,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255),
    full_name     VARCHAR(150) NOT NULL,
    auth_provider VARCHAR(20)  NOT NULL DEFAULT 'LOCAL',
    provider_id   VARCHAR(255),
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_users_email UNIQUE (email)
);

CREATE TABLE user_roles (
    user_id    CHAR(36)  NOT NULL,
    role_id    CHAR(36)  NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles (id)
);

CREATE TABLE user_profiles (
    user_id              CHAR(36)     NOT NULL,
    avatar_url           VARCHAR(500),
    bio                  VARCHAR(500),
    interests            VARCHAR(500),
    preferred_categories VARCHAR(255),
    created_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_user_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE refresh_tokens (
    id         CHAR(36)     NOT NULL,
    user_id    CHAR(36)     NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP    NOT NULL,
    revoked    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_refresh_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE password_reset_tokens (
    id         CHAR(36)     NOT NULL,
    user_id    CHAR(36)     NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP    NOT NULL,
    used       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_pwreset_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_pwreset_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- ---------- Communities ----------
CREATE TABLE communities (
    id          CHAR(36)     NOT NULL,
    name        VARCHAR(150) NOT NULL,
    description TEXT,
    category    VARCHAR(30)  NOT NULL,
    creator_id  CHAR(36)     NOT NULL,
    is_private  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_communities_name UNIQUE (name),
    CONSTRAINT fk_communities_creator FOREIGN KEY (creator_id) REFERENCES users (id)
);

CREATE TABLE community_members (
    community_id CHAR(36)    NOT NULL,
    user_id      CHAR(36)    NOT NULL,
    role         VARCHAR(20) NOT NULL DEFAULT 'MEMBER',
    created_at   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (community_id, user_id),
    CONSTRAINT fk_cm_community FOREIGN KEY (community_id) REFERENCES communities (id) ON DELETE CASCADE,
    CONSTRAINT fk_cm_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- ---------- Decision boards ----------
CREATE TABLE decisions (
    id              CHAR(36)     NOT NULL,
    owner_id        CHAR(36)     NOT NULL,
    community_id    CHAR(36),
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    category        VARCHAR(30)  NOT NULL,
    decision_type   VARCHAR(30),
    visibility      VARCHAR(10)  NOT NULL DEFAULT 'PRIVATE',
    status          VARCHAR(20)  NOT NULL DEFAULT 'DRAFT',
    deadline        TIMESTAMP    NULL,
    cover_image_url VARCHAR(500),
    tags            VARCHAR(500),
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_decisions_owner FOREIGN KEY (owner_id) REFERENCES users (id),
    CONSTRAINT fk_decisions_community FOREIGN KEY (community_id) REFERENCES communities (id) ON DELETE SET NULL
);

CREATE TABLE decision_options (
    id             CHAR(36)      NOT NULL,
    decision_id    CHAR(36)      NOT NULL,
    name           VARCHAR(200)  NOT NULL,
    description    TEXT,
    image_url      VARCHAR(500),
    estimated_cost DECIMAL(14,2),
    benefits       TEXT,
    risks          TEXT,
    time_required  VARCHAR(100),
    convenience    VARCHAR(255),
    notes          TEXT,
    display_order  INT           NOT NULL DEFAULT 0,
    created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_options_decision FOREIGN KEY (decision_id) REFERENCES decisions (id) ON DELETE CASCADE
);

CREATE TABLE comparison_criteria (
    id             CHAR(36)    NOT NULL,
    decision_id    CHAR(36)    NOT NULL,
    name           VARCHAR(100) NOT NULL,
    criterion_type VARCHAR(20) NOT NULL DEFAULT 'CUSTOM',
    weight         INT         NOT NULL DEFAULT 5,
    display_order  INT         NOT NULL DEFAULT 0,
    created_at     TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_criteria_name UNIQUE (decision_id, name),
    CONSTRAINT ck_criteria_weight CHECK (weight BETWEEN 1 AND 10),
    CONSTRAINT fk_criteria_decision FOREIGN KEY (decision_id) REFERENCES decisions (id) ON DELETE CASCADE
);

CREATE TABLE option_scores (
    id           CHAR(36)  NOT NULL,
    option_id    CHAR(36)  NOT NULL,
    criterion_id CHAR(36)  NOT NULL,
    score        INT       NOT NULL,
    created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_option_scores UNIQUE (option_id, criterion_id),
    CONSTRAINT ck_option_scores_range CHECK (score BETWEEN 1 AND 10),
    CONSTRAINT fk_scores_option FOREIGN KEY (option_id) REFERENCES decision_options (id) ON DELETE CASCADE,
    CONSTRAINT fk_scores_criterion FOREIGN KEY (criterion_id) REFERENCES comparison_criteria (id) ON DELETE CASCADE
);

CREATE TABLE option_pros_cons (
    id         CHAR(36)     NOT NULL,
    option_id  CHAR(36)     NOT NULL,
    kind       VARCHAR(10)  NOT NULL,
    content    VARCHAR(500) NOT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_pros_cons_kind CHECK (kind IN ('PRO', 'CON')),
    CONSTRAINT fk_pros_cons_option FOREIGN KEY (option_id) REFERENCES decision_options (id) ON DELETE CASCADE
);

CREATE TABLE decision_invitations (
    id            CHAR(36)     NOT NULL,
    decision_id   CHAR(36)     NOT NULL,
    invited_by    CHAR(36)     NOT NULL,
    invitee_id    CHAR(36),
    invitee_email VARCHAR(255) NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_invitations UNIQUE (decision_id, invitee_email),
    CONSTRAINT fk_inv_decision FOREIGN KEY (decision_id) REFERENCES decisions (id) ON DELETE CASCADE,
    CONSTRAINT fk_inv_inviter FOREIGN KEY (invited_by) REFERENCES users (id),
    CONSTRAINT fk_inv_invitee FOREIGN KEY (invitee_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE saved_decisions (
    id          CHAR(36)  NOT NULL,
    user_id     CHAR(36)  NOT NULL,
    decision_id CHAR(36)  NOT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_saved_decisions UNIQUE (user_id, decision_id),
    CONSTRAINT fk_saved_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_saved_decision FOREIGN KEY (decision_id) REFERENCES decisions (id) ON DELETE CASCADE
);

CREATE TABLE attachments (
    id           CHAR(36)     NOT NULL,
    decision_id  CHAR(36),
    uploaded_by  CHAR(36)     NOT NULL,
    file_name    VARCHAR(255) NOT NULL,
    file_url     VARCHAR(500) NOT NULL,
    content_type VARCHAR(100),
    size_bytes   BIGINT,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_attach_decision FOREIGN KEY (decision_id) REFERENCES decisions (id) ON DELETE CASCADE,
    CONSTRAINT fk_attach_user FOREIGN KEY (uploaded_by) REFERENCES users (id)
);

-- ---------- Polls & votes ----------
CREATE TABLE polls (
    id                CHAR(36)     NOT NULL,
    decision_id       CHAR(36)     NOT NULL,
    created_by        CHAR(36)     NOT NULL,
    question          VARCHAR(300) NOT NULL,
    poll_type         VARCHAR(20)  NOT NULL,
    anonymous         BOOLEAN      NOT NULL DEFAULT FALSE,
    allow_vote_change BOOLEAN      NOT NULL DEFAULT FALSE,
    max_choices       INT,
    closes_at         TIMESTAMP    NULL,
    closed_at         TIMESTAMP    NULL,
    status            VARCHAR(10)  NOT NULL DEFAULT 'OPEN',
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_polls_type CHECK (poll_type IN ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'RATING')),
    CONSTRAINT fk_polls_decision FOREIGN KEY (decision_id) REFERENCES decisions (id) ON DELETE CASCADE,
    CONSTRAINT fk_polls_creator FOREIGN KEY (created_by) REFERENCES users (id)
);

CREATE TABLE poll_options (
    id                 CHAR(36)     NOT NULL,
    poll_id            CHAR(36)     NOT NULL,
    decision_option_id CHAR(36),
    label              VARCHAR(200) NOT NULL,
    display_order      INT          NOT NULL DEFAULT 0,
    created_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_poll_options_poll FOREIGN KEY (poll_id) REFERENCES polls (id) ON DELETE CASCADE,
    CONSTRAINT fk_poll_options_option FOREIGN KEY (decision_option_id) REFERENCES decision_options (id) ON DELETE SET NULL
);

-- user_id is NULL for anonymous polls, so a vote can never be traced to a person.
CREATE TABLE votes (
    id             CHAR(36)  NOT NULL,
    poll_id        CHAR(36)  NOT NULL,
    poll_option_id CHAR(36)  NOT NULL,
    user_id        CHAR(36),
    rating         INT,
    created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_votes UNIQUE (poll_id, poll_option_id, user_id),
    CONSTRAINT ck_votes_rating CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
    CONSTRAINT fk_votes_poll FOREIGN KEY (poll_id) REFERENCES polls (id) ON DELETE CASCADE,
    CONSTRAINT fk_votes_option FOREIGN KEY (poll_option_id) REFERENCES poll_options (id) ON DELETE CASCADE,
    CONSTRAINT fk_votes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
);

-- Records WHO voted (never WHAT they chose). This is the duplicate-vote guard.
CREATE TABLE poll_participations (
    id         CHAR(36)  NOT NULL,
    poll_id    CHAR(36)  NOT NULL,
    user_id    CHAR(36)  NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_poll_participation UNIQUE (poll_id, user_id),
    CONSTRAINT fk_pp_poll FOREIGN KEY (poll_id) REFERENCES polls (id) ON DELETE CASCADE,
    CONSTRAINT fk_pp_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- ---------- Discussion ----------
CREATE TABLE comments (
    id          CHAR(36)  NOT NULL,
    decision_id CHAR(36)  NOT NULL,
    option_id   CHAR(36),
    parent_id   CHAR(36),
    author_id   CHAR(36)  NOT NULL,
    content     TEXT      NOT NULL,
    deleted     BOOLEAN   NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_comments_decision FOREIGN KEY (decision_id) REFERENCES decisions (id) ON DELETE CASCADE,
    CONSTRAINT fk_comments_option FOREIGN KEY (option_id) REFERENCES decision_options (id) ON DELETE SET NULL,
    CONSTRAINT fk_comments_parent FOREIGN KEY (parent_id) REFERENCES comments (id) ON DELETE CASCADE,
    CONSTRAINT fk_comments_author FOREIGN KEY (author_id) REFERENCES users (id)
);

CREATE TABLE comment_likes (
    id         CHAR(36)  NOT NULL,
    comment_id CHAR(36)  NOT NULL,
    user_id    CHAR(36)  NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_comment_likes UNIQUE (comment_id, user_id),
    CONSTRAINT fk_likes_comment FOREIGN KEY (comment_id) REFERENCES comments (id) ON DELETE CASCADE,
    CONSTRAINT fk_likes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Flagged comments for moderation (separate from `reports`, which are exported analysis reports).
CREATE TABLE comment_reports (
    id          CHAR(36)     NOT NULL,
    comment_id  CHAR(36)     NOT NULL,
    reporter_id CHAR(36)     NOT NULL,
    reason      VARCHAR(300) NOT NULL,
    status      VARCHAR(20)  NOT NULL DEFAULT 'OPEN',
    resolved_by CHAR(36),
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_comment_reports UNIQUE (comment_id, reporter_id),
    CONSTRAINT fk_cr_comment FOREIGN KEY (comment_id) REFERENCES comments (id) ON DELETE CASCADE,
    CONSTRAINT fk_cr_reporter FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_cr_resolver FOREIGN KEY (resolved_by) REFERENCES users (id) ON DELETE SET NULL
);

-- ---------- Notifications, reports, audit ----------
CREATE TABLE notifications (
    id                CHAR(36)     NOT NULL,
    user_id           CHAR(36)     NOT NULL,
    notification_type VARCHAR(40)  NOT NULL,
    title             VARCHAR(200) NOT NULL,
    message           VARCHAR(500),
    link              VARCHAR(300),
    is_read           BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE reports (
    id            CHAR(36)    NOT NULL,
    decision_id   CHAR(36),
    generated_by  CHAR(36)    NOT NULL,
    report_type   VARCHAR(30) NOT NULL,
    report_format VARCHAR(10) NOT NULL,
    file_path     VARCHAR(500),
    created_at    TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_reports_decision FOREIGN KEY (decision_id) REFERENCES decisions (id) ON DELETE SET NULL,
    CONSTRAINT fk_reports_user FOREIGN KEY (generated_by) REFERENCES users (id)
);

CREATE TABLE audit_logs (
    id          CHAR(36)    NOT NULL,
    actor_id    CHAR(36),
    action      VARCHAR(60) NOT NULL,
    entity_type VARCHAR(40),
    entity_id   CHAR(36),
    details     TEXT,
    ip_address  VARCHAR(45),
    created_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
);

-- ---------- Indexes ----------
CREATE INDEX idx_decisions_owner     ON decisions (owner_id);
CREATE INDEX idx_decisions_status    ON decisions (status);
CREATE INDEX idx_decisions_category  ON decisions (category);
CREATE INDEX idx_decisions_community ON decisions (community_id);
CREATE INDEX idx_options_decision    ON decision_options (decision_id);
CREATE INDEX idx_polls_decision      ON polls (decision_id);
CREATE INDEX idx_votes_poll          ON votes (poll_id);
CREATE INDEX idx_comments_decision   ON comments (decision_id, created_at);
CREATE INDEX idx_comments_parent     ON comments (parent_id);
CREATE INDEX idx_notifications_user  ON notifications (user_id, is_read);
CREATE INDEX idx_communities_category ON communities (category);
CREATE INDEX idx_audit_actor         ON audit_logs (actor_id);
