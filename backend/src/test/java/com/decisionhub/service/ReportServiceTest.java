package com.decisionhub.service;

import com.decisionhub.dto.AccountDtos.VotingHistoryItem;
import com.decisionhub.dto.CommunityDtos.CommunityResponse;
import com.decisionhub.dto.DecisionDtos.DecisionResponse;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.util.ReportTable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ReportServiceTest {

    private DecisionService decisionService;
    private CommunityService communityService;
    private AccountService accountService;
    private ReportService service;

    @BeforeEach
    void setUp() {
        decisionService = mock(DecisionService.class);
        communityService = mock(CommunityService.class);
        accountService = mock(AccountService.class);
        service = new ReportService(decisionService, mock(PollService.class), communityService, accountService);
    }

    @Test
    void decisionsReportHasHeaderAndOneRowPerDecision() {
        DecisionResponse d = mock(DecisionResponse.class);
        when(d.title()).thenReturn("Buy laptop");
        when(d.category()).thenReturn("TECH");
        when(decisionService.list(eq("a@b.c"), eq("mine"), any(), any(), any())).thenReturn(List.of(d));

        ReportTable table = service.table("a@b.c", "decisions");

        assertEquals("Title", table.headers().get(0));
        assertEquals(1, table.rows().size());
        assertEquals("Buy laptop", table.rows().get(0).get(0));
        assertTrue(service.csv("a@b.c", "decisions").contains("Buy laptop"));
    }

    @Test
    void communitiesAndVotingReportsWork() {
        CommunityResponse c = mock(CommunityResponse.class);
        when(c.name()).thenReturn("Tech group");
        when(communityService.list(eq("a@b.c"), eq("mine"), any(), any())).thenReturn(List.of(c));
        when(accountService.votingHistory("a@b.c")).thenReturn(List.of(
                new VotingHistoryItem("p1", "Best phone?", "ACTIVE", "d1", "Phone", LocalDateTime.of(2026, 1, 1, 9, 0))));

        assertEquals("Tech group", service.table("a@b.c", "communities").rows().get(0).get(0));
        assertEquals("Phone", service.table("a@b.c", "voting").rows().get(0).get(0));
    }

    @Test
    void typeIsNotCaseSensitive() {
        when(decisionService.list(any(), any(), any(), any(), any())).thenReturn(List.of());
        assertEquals("My decisions", service.table("a@b.c", "DECISIONS").title());
    }

    @Test
    void unknownTypeIsRejected() {
        assertThrows(BadRequestException.class, () -> service.csv("a@b.c", "salaries"));
        assertThrows(BadRequestException.class, () -> service.xlsx("a@b.c", null));
    }

    @Test
    void excelAndPdfFilesHaveTheRightFormat() {
        when(decisionService.list(any(), any(), any(), any(), any())).thenReturn(List.of());

        byte[] xlsx = service.xlsx("a@b.c", "decisions");
        byte[] pdf = service.pdf("a@b.c", "decisions");

        assertEquals((byte) 'P', xlsx[0]);                                   // .xlsx is a zip file: "PK"
        assertEquals((byte) 'K', xlsx[1]);
        assertTrue(new String(pdf, 0, 5, StandardCharsets.ISO_8859_1).startsWith("%PDF-"));
    }
}
