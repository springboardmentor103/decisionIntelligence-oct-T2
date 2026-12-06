package com.decisionhub.service;

import com.decisionhub.dto.AccountDtos.VotingHistoryItem;
import com.decisionhub.dto.CommunityDtos.CommunityResponse;
import com.decisionhub.dto.DecisionDtos.DecisionResponse;
import com.decisionhub.dto.PollDtos.PollResponse;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.util.CsvWriter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/** Builds CSV reports of the logged-in user's own data (decisions, polls, communities, voting history). */
@Service
public class ReportService {

    private final DecisionService decisionService;
    private final PollService pollService;
    private final CommunityService communityService;
    private final AccountService accountService;

    public ReportService(DecisionService decisionService, PollService pollService,
                         CommunityService communityService, AccountService accountService) {
        this.decisionService = decisionService;
        this.pollService = pollService;
        this.communityService = communityService;
        this.accountService = accountService;
    }

    @Transactional(readOnly = true)
    public String csv(String email, String type) {
        return switch (type == null ? "" : type.toLowerCase()) {
            case "decisions" -> decisions(email);
            case "polls" -> polls(email);
            case "communities" -> communities(email);
            case "voting" -> voting(email);
            default -> throw new BadRequestException("Report type must be decisions, polls, communities or voting");
        };
    }

    private String decisions(String email) {
        CsvWriter csv = new CsvWriter().row(List.of("Title", "Category", "Type", "Visibility", "Status", "Options", "Deadline", "Created"));
        for (DecisionResponse d : decisionService.list(email, "mine", null, null, null)) {
            csv.row(java.util.Arrays.asList(d.title(), d.category(), d.decisionType(), d.visibility(), d.status(),
                    d.optionCount(), d.deadline(), d.createdAt()));
        }
        return csv.toString();
    }

    private String polls(String email) {
        CsvWriter csv = new CsvWriter().row(List.of("Decision", "Question", "Type", "Status", "Voters", "Closes"));
        for (DecisionResponse d : decisionService.list(email, "mine", null, null, null)) {
            for (PollResponse p : pollService.listForDecision(email, d.id())) {
                csv.row(java.util.Arrays.asList(d.title(), p.question(), p.pollType(), p.status(), p.totalVoters(), p.closesAt()));
            }
        }
        return csv.toString();
    }

    private String communities(String email) {
        CsvWriter csv = new CsvWriter().row(List.of("Name", "Category", "Private", "Members", "My role", "Created"));
        for (CommunityResponse c : communityService.list(email, "mine", null, null)) {
            csv.row(java.util.Arrays.asList(c.name(), c.category(), c.privateCommunity(), c.memberCount(), c.myRole(), c.createdAt()));
        }
        return csv.toString();
    }

    private String voting(String email) {
        CsvWriter csv = new CsvWriter().row(List.of("Decision", "Poll", "Poll status", "Voted at"));
        List<VotingHistoryItem> items = new ArrayList<>(accountService.votingHistory(email));
        for (VotingHistoryItem v : items) {
            csv.row(java.util.Arrays.asList(v.decisionTitle(), v.pollQuestion(), v.pollStatus(), v.votedAt()));
        }
        return csv.toString();
    }
}
