package com.decisionhub.repository;

import com.decisionhub.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, String> {

    List<Comment> findByDecisionIdOrderByCreatedAtAsc(String decisionId);

    List<Comment> findByDecisionIdInOrderByCreatedAtAsc(Collection<String> decisionIds);

    List<Comment> findByAuthorId(String authorId);

    long countByDecisionIdAndDeletedFalse(String decisionId);

    long countByAuthorIdAndDeletedFalse(String authorId);

    long countByDeletedFalse();
}
