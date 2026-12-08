package com.decisionhub.service;

import com.decisionhub.dto.DecisionDtos.DecisionResponse;
import com.decisionhub.dto.PollDtos.PollOverviewItem;
import com.decisionhub.dto.PollDtos.PollResponse;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PollOverviewServiceTest {

    private final DecisionService decisionService = mock(DecisionService.class);
    private final PollService pollService = mock(PollService.class);
    private final PollOverviewService service = new PollOverviewService(decisionService, pollService);

    private static DecisionResponse decision(String id, String title) {
        DecisionResponse d = mock(DecisionResponse.class);
        when(d.id()).thenReturn(id);
        when(d.title()).thenReturn(title);
        return d;
    }

    private static PollResponse poll(String decisionId) {
        PollResponse p = mock(PollResponse.class);
        when(p.decisionId()).thenReturn(decisionId);
        return p;
    }

    @Test
    void everyPollCarriesItsDecisionTitle() {
        // create the fake objects first: Mockito does not allow creating a mock inside a when(...) line
        DecisionResponse d1 = decision("d1", "Laptop");
        DecisionResponse d2 = decision("d2", "Phone");
        PollResponse p1 = poll("d1");
        PollResponse p2 = poll("d2");
        when(decisionService.list(eq("asha@example.com"), any(), any(), any(), any())).thenReturn(List.of(d1, d2));
        when(pollService.listForViewableDecisions(eq("asha@example.com"), any())).thenReturn(List.of(p1, p2));

        List<PollOverviewItem> items = service.all("asha@example.com");

        assertEquals(2, items.size());
        assertEquals("Laptop", items.get(0).decisionTitle());
        assertEquals(p1, items.get(0).poll());
        assertEquals("Phone", items.get(1).decisionTitle());
        verify(pollService).listForViewableDecisions("asha@example.com", Set.of("d1", "d2"));
    }

    @Test
    void noDecisionsMeansNoPolls() {
        when(decisionService.list(eq("asha@example.com"), any(), any(), any(), any())).thenReturn(List.of());
        when(pollService.listForViewableDecisions(eq("asha@example.com"), any())).thenReturn(List.of());

        assertTrue(service.all("asha@example.com").isEmpty());
    }
}
