package com.decisionhub.service;

import com.decisionhub.dto.DecisionDtos.DecisionResponse;
import com.decisionhub.dto.PollDtos.PollOverviewItem;
import com.decisionhub.dto.PollDtos.PollResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** One call that returns every poll the user can see, with its decision title (replaces one request per decision). */
@Service
public class PollOverviewService {

    private final DecisionService decisionService;
    private final PollService pollService;

    public PollOverviewService(DecisionService decisionService, PollService pollService) {
        this.decisionService = decisionService;
        this.pollService = pollService;
    }

    @Transactional(readOnly = true)
    public List<PollOverviewItem> all(String email) {
        List<DecisionResponse> decisions = decisionService.list(email, null, null, null, null);
        Map<String, String> titles = new HashMap<>();
        decisions.forEach(d -> titles.put(d.id(), d.title()));
        List<PollResponse> polls = pollService.listForViewableDecisions(email, titles.keySet());
        return polls.stream().map(p -> new PollOverviewItem(p, titles.get(p.decisionId()))).toList();
    }
}
