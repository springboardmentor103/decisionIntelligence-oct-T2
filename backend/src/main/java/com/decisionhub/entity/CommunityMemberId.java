package com.decisionhub.entity;

import java.io.Serializable;
import java.util.Objects;

/** Composite primary key (community_id, user_id) of community_members. */
public class CommunityMemberId implements Serializable {

    private String communityId;
    private String userId;

    public CommunityMemberId() {
    }

    public CommunityMemberId(String communityId, String userId) {
        this.communityId = communityId;
        this.userId = userId;
    }

    public String getCommunityId() {
        return communityId;
    }

    public String getUserId() {
        return userId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof CommunityMemberId other)) {
            return false;
        }
        return Objects.equals(communityId, other.communityId) && Objects.equals(userId, other.userId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(communityId, userId);
    }
}
