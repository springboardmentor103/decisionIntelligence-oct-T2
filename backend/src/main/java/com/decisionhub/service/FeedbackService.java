package com.decisionhub.service;

import com.decisionhub.dto.FeedbackDtos.*;
import com.decisionhub.entity.Feedback;
import com.decisionhub.entity.User;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.FeedbackRepository;
import com.decisionhub.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Platform feedback: users send ratings/suggestions, admins read and mark them. */
@Service
public class FeedbackService {

    static final Set<String> CATEGORIES = Set.of("GENERAL", "BUG", "FEATURE", "UI", "PERFORMANCE", "OTHER");
    static final Set<String> STATUSES = Set.of("NEW", "REVIEWED", "RESOLVED");

    private final FeedbackRepository repository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUser;

    public FeedbackService(FeedbackRepository repository, UserRepository userRepository, CurrentUserService currentUser) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.currentUser = currentUser;
    }

    @Transactional
    public FeedbackResponse create(String email, CreateFeedbackRequest request) {
        User user = currentUser.require(email);
        String category = request.category().trim().toUpperCase();
        if (!CATEGORIES.contains(category)) {
            throw new BadRequestException("Category must be one of " + CATEGORIES);
        }
        Feedback f = new Feedback();
        f.setUserId(user.getId());
        f.setRating(request.rating());
        f.setCategory(category);
        f.setMessage(request.message().trim());
        return toResponse(repository.save(f), user.getFullName());
    }

    @Transactional(readOnly = true)
    public List<FeedbackResponse> mine(String email) {
        User user = currentUser.require(email);
        return repository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(f -> toResponse(f, user.getFullName())).toList();
    }

    @Transactional(readOnly = true)
    public FeedbackSummary adminList(String status) {
        List<Feedback> all = (status == null || status.isBlank())
                ? repository.findAllByOrderByCreatedAtDesc()
                : repository.findByStatusOrderByCreatedAtDesc(status.trim().toUpperCase());
        Map<String, String> names = new HashMap<>();
        userRepository.findAllById(all.stream().map(Feedback::getUserId).distinct().toList())
                .forEach(u -> names.put(u.getId(), u.getFullName()));
        Double avg = repository.averageRating();
        return new FeedbackSummary(repository.count(), avg == null ? 0 : Math.round(avg * 10) / 10.0,
                all.stream().map(f -> toResponse(f, names.get(f.getUserId()))).toList());
    }

    @Transactional
    public FeedbackResponse update(String id, UpdateFeedbackRequest request) {
        Feedback f = repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Feedback not found"));
        String status = request.status().trim().toUpperCase();
        if (!STATUSES.contains(status)) {
            throw new BadRequestException("Status must be one of " + STATUSES);
        }
        f.setStatus(status);
        f.setAdminNote(request.adminNote());
        String name = userRepository.findById(f.getUserId()).map(User::getFullName).orElse(null);
        return toResponse(repository.save(f), name);
    }

    private static FeedbackResponse toResponse(Feedback f, String userName) {
        return new FeedbackResponse(f.getId(), f.getUserId(), userName, f.getRating(), f.getCategory(),
                f.getMessage(), f.getStatus(), f.getAdminNote(), f.getCreatedAt());
    }
}
