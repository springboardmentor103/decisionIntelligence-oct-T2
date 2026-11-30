package com.decisionhub.repository;

import com.decisionhub.entity.CommentLike;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CommentLikeRepository extends JpaRepository<CommentLike, String> {

    List<CommentLike> findByCommentIdIn(Collection<String> commentIds);

    Optional<CommentLike> findByCommentIdAndUserId(String commentId, String userId);

    boolean existsByCommentIdAndUserId(String commentId, String userId);

    long countByCommentId(String commentId);
}
