package com.decisionhub.repository;

import com.decisionhub.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface FeedbackRepository extends JpaRepository<Feedback, String> {

    List<Feedback> findByUserIdOrderByCreatedAtDesc(String userId);

    List<Feedback> findAllByOrderByCreatedAtDesc();

    List<Feedback> findByStatusOrderByCreatedAtDesc(String status);

    @Query("select avg(f.rating) from Feedback f")
    Double averageRating();
}
