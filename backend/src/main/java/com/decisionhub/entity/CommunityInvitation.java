package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps `community_invitations`: someone invited (by email) to join a community. */
@Entity
@Table(name = "community_invitations")
public class CommunityInvitation extends BaseEntity {

    @Column(name = "community_id", length = 36, nullable = false)
    private String communityId;

    @Column(name = "invited_by", length = 36, nullable = false)
    private String invitedBy;

    @Column(name = "invitee_id", length = 36)
    private String inviteeId;

    @Column(name = "invitee_email", length = 255, nullable = false)
    private String inviteeEmail;

    /** PENDING, ACCEPTED or DECLINED. */
    @Column(name = "status", length = 20, nullable = false)
    private String status = "PENDING";

    public String getCommunityId() {
        return communityId;
    }

    public void setCommunityId(String communityId) {
        this.communityId = communityId;
    }

    public String getInvitedBy() {
        return invitedBy;
    }

    public void setInvitedBy(String invitedBy) {
        this.invitedBy = invitedBy;
    }

    public String getInviteeId() {
        return inviteeId;
    }

    public void setInviteeId(String inviteeId) {
        this.inviteeId = inviteeId;
    }

    public String getInviteeEmail() {
        return inviteeEmail;
    }

    public void setInviteeEmail(String inviteeEmail) {
        this.inviteeEmail = inviteeEmail;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
