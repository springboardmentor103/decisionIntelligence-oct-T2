package com.decisionhub.service;

import com.decisionhub.dto.UpdateProfileRequest;
import com.decisionhub.dto.UserResponse;
import com.decisionhub.entity.User;
import com.decisionhub.entity.UserProfile;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.mapper.UserMapper;
import com.decisionhub.repository.UserProfileRepository;
import com.decisionhub.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reads and updates the logged-in user's own account and profile. */
@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;

    public UserService(UserRepository userRepository, UserProfileRepository userProfileRepository) {
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email) {
        User user = findUser(email);
        UserProfile profile = userProfileRepository.findById(user.getId()).orElse(null);
        return UserMapper.toResponse(user, profile);
    }

    @Transactional
    public UserResponse updateProfile(String email, UpdateProfileRequest request) {
        User user = findUser(email);

        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
            userRepository.save(user);
        }

        UserProfile profile = userProfileRepository.findById(user.getId())
                .orElseGet(() -> new UserProfile(user.getId()));
        if (request.bio() != null) {
            profile.setBio(request.bio());
        }
        if (request.interests() != null) {
            profile.setInterests(request.interests());
        }
        if (request.preferredCategories() != null) {
            profile.setPreferredCategories(request.preferredCategories());
        }
        UserProfile savedProfile = userProfileRepository.save(profile);

        return UserMapper.toResponse(user, savedProfile);
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }
}
