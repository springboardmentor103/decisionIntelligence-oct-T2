package com.decisionhub.service;

import com.decisionhub.dto.FeedbackDtos.CreateFeedbackRequest;
import com.decisionhub.dto.FeedbackDtos.FeedbackResponse;
import com.decisionhub.dto.FeedbackDtos.FeedbackSummary;
import com.decisionhub.dto.FeedbackDtos.UpdateFeedbackRequest;
import com.decisionhub.entity.Feedback;
import com.decisionhub.entity.User;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.FeedbackRepository;
import com.decisionhub.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static com.decisionhub.support.TestEntities.user;
import static com.decisionhub.support.TestEntities.withId;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class FeedbackServiceTest {

    private FeedbackRepository repository;
    private UserRepository userRepository;
    private CurrentUserService currentUser;
    private FeedbackService service;
    private User asha;

    @BeforeEach
    void setUp() {
        repository = mock(FeedbackRepository.class);
        userRepository = mock(UserRepository.class);
        currentUser = mock(CurrentUserService.class);
        service = new FeedbackService(repository, userRepository, currentUser);
        asha = user("u1", "asha@example.com", "Asha");
        when(currentUser.require("asha@example.com")).thenReturn(asha);
        when(repository.save(any(Feedback.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void createStoresTrimmedMessageAndUpperCaseCategory() {
        FeedbackResponse response = service.create("asha@example.com", new CreateFeedbackRequest(5, " bug ", "  Button is broken  "));

        assertEquals("BUG", response.category());
        assertEquals("Button is broken", response.message());
        assertEquals(5, response.rating());
        assertEquals("u1", response.userId());
        assertEquals("Asha", response.userName());
        assertEquals("NEW", response.status());
    }

    @Test
    void createRejectsUnknownCategory() {
        assertThrows(BadRequestException.class,
                () -> service.create("asha@example.com", new CreateFeedbackRequest(3, "NONSENSE", "hello")));
        verify(repository, never()).save(any());
    }

    @Test
    void mineReturnsOnlyMyFeedback() {
        Feedback f = new Feedback();
        withId(f, "f1");
        f.setUserId("u1");
        f.setRating(4);
        f.setCategory("UI");
        f.setMessage("Nice");
        when(repository.findByUserIdOrderByCreatedAtDesc("u1")).thenReturn(List.of(f));

        List<FeedbackResponse> list = service.mine("asha@example.com");

        assertEquals(1, list.size());
        assertEquals("f1", list.get(0).id());
        assertEquals("Asha", list.get(0).userName());
    }

    @Test
    void adminListRoundsAverageToOneDecimal() {
        when(repository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());
        when(repository.averageRating()).thenReturn(4.26);
        when(repository.count()).thenReturn(7L);

        FeedbackSummary summary = service.adminList(null);

        assertEquals(7L, summary.total());
        assertEquals(4.3, summary.averageRating());
    }

    @Test
    void adminListAverageIsZeroWhenThereIsNoFeedback() {
        when(repository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());
        when(repository.averageRating()).thenReturn(null);

        assertEquals(0.0, service.adminList("").averageRating());
    }

    @Test
    void adminListFiltersByStatus() {
        when(repository.findByStatusOrderByCreatedAtDesc("RESOLVED")).thenReturn(List.of());
        service.adminList("resolved");
        verify(repository).findByStatusOrderByCreatedAtDesc("RESOLVED");
    }

    @Test
    void updateChangesStatusAndNote() {
        Feedback f = new Feedback();
        withId(f, "f1");
        f.setUserId("u1");
        f.setStatus("NEW");
        when(repository.findById("f1")).thenReturn(Optional.of(f));
        when(userRepository.findById("u1")).thenReturn(Optional.of(asha));

        FeedbackResponse response = service.update("f1", new UpdateFeedbackRequest("reviewed", "Thanks"));

        assertEquals("REVIEWED", response.status());
        assertEquals("Thanks", response.adminNote());
    }

    @Test
    void updateRejectsUnknownStatus() {
        Feedback f = new Feedback();
        withId(f, "f1");
        when(repository.findById("f1")).thenReturn(Optional.of(f));
        assertThrows(BadRequestException.class, () -> service.update("f1", new UpdateFeedbackRequest("DONE", null)));
    }

    @Test
    void updateUnknownFeedbackIsNotFound() {
        when(repository.findById("missing")).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.update("missing", new UpdateFeedbackRequest("NEW", null)));
    }
}
