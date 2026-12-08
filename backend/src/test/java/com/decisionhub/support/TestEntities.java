package com.decisionhub.support;

import com.decisionhub.entity.Community;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.User;
import org.springframework.test.util.ReflectionTestUtils;

/** Small helpers that build entities with an id (ids are normally created when saving to the database). */
public final class TestEntities {

    private TestEntities() {
    }

    public static <T> T withId(T entity, String id) {
        ReflectionTestUtils.setField(entity, "id", id);
        return entity;
    }

    public static User user(String id, String email, String name) {
        User u = new User();
        withId(u, id);
        u.setEmail(email);
        u.setFullName(name);
        u.setEnabled(true);
        return u;
    }

    public static Decision decision(String id, String ownerId, String title) {
        Decision d = new Decision();
        withId(d, id);
        d.setOwnerId(ownerId);
        d.setTitle(title);
        return d;
    }

    public static Community community(String id, String creatorId, String name) {
        Community c = new Community();
        withId(c, id);
        c.setCreatorId(creatorId);
        c.setName(name);
        return c;
    }
}
