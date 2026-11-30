package com.decisionhub.repository;

import com.decisionhub.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, String> {

    List<Notification> findTop100ByUserIdOrderByCreatedAtDesc(String userId);

    List<Notification> findTop100ByUserIdAndSeenFalseOrderByCreatedAtDesc(String userId);

    List<Notification> findByUserIdAndSeenFalse(String userId);

    long countByUserIdAndSeenFalse(String userId);

    boolean existsByUserIdAndNotificationTypeAndLink(String userId, String notificationType, String link);
}
