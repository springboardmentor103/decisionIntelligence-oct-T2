package com.decisionhub.repository;

import com.decisionhub.entity.CommentReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommentReportRepository extends JpaRepository<CommentReport, String> {

    List<CommentReport> findByStatusOrderByCreatedAtDesc(String status);

    List<CommentReport> findAllByOrderByCreatedAtDesc();

    List<CommentReport> findByCommentIdAndStatus(String commentId, String status);

    boolean existsByCommentIdAndReporterId(String commentId, String reporterId);

    long countByStatus(String status);
}
