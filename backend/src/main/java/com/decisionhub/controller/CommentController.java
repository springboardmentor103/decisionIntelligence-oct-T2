package com.decisionhub.controller;

import com.decisionhub.dto.ApiResponse;
import com.decisionhub.dto.CommentDtos.CommentResponse;
import com.decisionhub.dto.CommentDtos.CreateCommentRequest;
import com.decisionhub.dto.CommentDtos.LikeResponse;
import com.decisionhub.dto.CommentDtos.UpdateCommentRequest;
import com.decisionhub.service.CommentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Discussion forum: comments, replies and likes on a decision. */
@RestController
@RequestMapping("/api")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @GetMapping("/decisions/{decisionId}/comments")
    public ApiResponse<List<CommentResponse>> list(Authentication authentication,
                                                   @PathVariable String decisionId,
                                                   @RequestParam(required = false) String optionId,
                                                   @RequestParam(required = false) String type) {
        return ApiResponse.ok(commentService.list(authentication.getName(), decisionId, optionId, type));
    }

    @PostMapping("/decisions/{decisionId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CommentResponse> create(Authentication authentication, @PathVariable String decisionId,
                                               @Valid @RequestBody CreateCommentRequest request) {
        return ApiResponse.ok("Comment posted", commentService.create(authentication.getName(), decisionId, request));
    }

    @PutMapping("/comments/{commentId}")
    public ApiResponse<CommentResponse> update(Authentication authentication, @PathVariable String commentId,
                                               @Valid @RequestBody UpdateCommentRequest request) {
        return ApiResponse.ok("Comment updated", commentService.update(authentication.getName(), commentId, request));
    }

    @DeleteMapping("/comments/{commentId}")
    public ApiResponse<Void> delete(Authentication authentication, @PathVariable String commentId) {
        commentService.delete(authentication.getName(), commentId);
        return ApiResponse.ok("Comment deleted", null);
    }

    @PostMapping("/comments/{commentId}/like")
    public ApiResponse<LikeResponse> like(Authentication authentication, @PathVariable String commentId) {
        return ApiResponse.ok(commentService.like(authentication.getName(), commentId));
    }

    @DeleteMapping("/comments/{commentId}/like")
    public ApiResponse<LikeResponse> unlike(Authentication authentication, @PathVariable String commentId) {
        return ApiResponse.ok(commentService.unlike(authentication.getName(), commentId));
    }
}
