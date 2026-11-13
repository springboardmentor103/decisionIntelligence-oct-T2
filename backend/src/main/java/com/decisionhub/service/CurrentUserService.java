package com.decisionhub.service;

import com.decisionhub.entity.User;
import com.decisionhub.exception.UnauthorizedException;
import com.decisionhub.repository.UserRepository;
import org.springframework.stereotype.Service;

/** Finds the logged-in user from the email stored in the JWT. */
@Service
public class CurrentUserService {

    private final UserRepository userRepository;

    public CurrentUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User require(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("User not found"));
    }
}
