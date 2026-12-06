package com.decisionhub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Maps `feedback`: ratings and suggestions sent by users about the platform. */
@Entity
@Table(name = "feedback")
public class Feedback extends BaseEntity {

    @Column(name = "user_id", length = 36, nullable = false)
    private String userId;

    @Column(name = "rating", nullable = false)
    private int rating;

    @Column(name = "category", length = 30, nullable = false)
    private String category;

    @Column(name = "message", length = 2000, nullable = false)
    private String message;

    @Column(name = "status", length = 20, nullable = false)
    private String status = "NEW";

    @Column(name = "admin_note", length = 1000)
    private String adminNote;

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public int getRating() { return rating; }
    public void setRating(int rating) { this.rating = rating; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getAdminNote() { return adminNote; }
    public void setAdminNote(String adminNote) { this.adminNote = adminNote; }
}
