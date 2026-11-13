package com.decisionhub.service;

import com.decisionhub.dto.ComparisonDtos.ComparisonResponse;
import com.decisionhub.dto.ComparisonDtos.CriterionRequest;
import com.decisionhub.dto.ComparisonDtos.CriterionResponse;
import com.decisionhub.dto.ComparisonDtos.OptionComparison;
import com.decisionhub.dto.ComparisonDtos.ProConRequest;
import com.decisionhub.dto.ComparisonDtos.ProConResponse;
import com.decisionhub.dto.ComparisonDtos.ScoreItem;
import com.decisionhub.dto.ComparisonDtos.ScoreView;
import com.decisionhub.dto.ComparisonDtos.ScoresRequest;
import com.decisionhub.entity.ComparisonCriterion;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.DecisionOption;
import com.decisionhub.entity.OptionProCon;
import com.decisionhub.entity.OptionScore;
import com.decisionhub.entity.User;
import com.decisionhub.enums.CriterionType;
import com.decisionhub.enums.ProConKind;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ConflictException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.ComparisonCriterionRepository;
import com.decisionhub.repository.DecisionOptionRepository;
import com.decisionhub.repository.OptionProConRepository;
import com.decisionhub.repository.OptionScoreRepository;
import com.decisionhub.util.EnumParser;
import com.decisionhub.util.NumberUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Option comparison: criteria (with weights), scores per option, pros and cons, and the ranking.
 * Scores run from 1 to 10 and a higher score is always better. Weighted total = sum of score x weight.
 */
@Service
public class ComparisonService {

    private record DefaultCriterion(String name, CriterionType type, int weight) {
    }

    private static final List<DefaultCriterion> DEFAULTS = List.of(
            new DefaultCriterion("Cost", CriterionType.COST, 8),
            new DefaultCriterion("Benefits", CriterionType.BENEFIT, 8),
            new DefaultCriterion("Risk", CriterionType.RISK, 6),
            new DefaultCriterion("Time", CriterionType.TIME, 5),
            new DefaultCriterion("Convenience", CriterionType.CONVENIENCE, 4));

    private final ComparisonCriterionRepository criterionRepository;
    private final DecisionOptionRepository optionRepository;
    private final OptionScoreRepository scoreRepository;
    private final OptionProConRepository proConRepository;
    private final DecisionAccessService access;
    private final CurrentUserService currentUser;

    public ComparisonService(ComparisonCriterionRepository criterionRepository,
                             DecisionOptionRepository optionRepository,
                             OptionScoreRepository scoreRepository,
                             OptionProConRepository proConRepository,
                             DecisionAccessService access,
                             CurrentUserService currentUser) {
        this.criterionRepository = criterionRepository;
        this.optionRepository = optionRepository;
        this.scoreRepository = scoreRepository;
        this.proConRepository = proConRepository;
        this.access = access;
        this.currentUser = currentUser;
    }

    // ------------------------------------------------------------------ criteria

    @Transactional(readOnly = true)
    public List<CriterionResponse> listCriteria(String email, String decisionId) {
        User user = currentUser.require(email);
        access.getViewable(decisionId, user);
        return criteriaOf(decisionId).stream().map(ComparisonService::toCriterion).toList();
    }

    @Transactional
    public CriterionResponse addCriterion(String email, String decisionId, CriterionRequest request) {
        User user = currentUser.require(email);
        access.getOwned(decisionId, user);
        String name = request.name().trim();
        if (criterionRepository.existsByDecisionIdAndNameIgnoreCase(decisionId, name)) {
            throw new ConflictException("A criterion named '" + name + "' already exists");
        }
        CriterionType type = request.criterionType() == null || request.criterionType().isBlank()
                ? CriterionType.CUSTOM
                : EnumParser.parse(CriterionType.class, request.criterionType(), "criterionType");
        int weight = request.weight() == null ? 5 : request.weight();
        return toCriterion(createCriterion(decisionId, name, type, weight));
    }

    /** Adds Cost, Benefits, Risk, Time and Convenience (skipping any that already exist). */
    @Transactional
    public List<CriterionResponse> addDefaultCriteria(String email, String decisionId) {
        User user = currentUser.require(email);
        access.getOwned(decisionId, user);
        for (DefaultCriterion item : DEFAULTS) {
            if (!criterionRepository.existsByDecisionIdAndNameIgnoreCase(decisionId, item.name())) {
                createCriterion(decisionId, item.name(), item.type(), item.weight());
            }
        }
        return criteriaOf(decisionId).stream().map(ComparisonService::toCriterion).toList();
    }

    @Transactional
    public CriterionResponse updateCriterion(String email, String decisionId, String criterionId,
                                             CriterionRequest request) {
        User user = currentUser.require(email);
        access.getOwned(decisionId, user);
        ComparisonCriterion criterion = findCriterion(decisionId, criterionId);

        String name = request.name().trim();
        if (!name.equalsIgnoreCase(criterion.getName())
                && criterionRepository.existsByDecisionIdAndNameIgnoreCase(decisionId, name)) {
            throw new ConflictException("A criterion named '" + name + "' already exists");
        }
        criterion.setName(name);
        if (request.weight() != null) {
            criterion.setWeight(request.weight());
        }
        if (request.criterionType() != null && !request.criterionType().isBlank()) {
            criterion.setCriterionType(
                    EnumParser.parse(CriterionType.class, request.criterionType(), "criterionType").name());
        }
        return toCriterion(criterionRepository.save(criterion));
    }

    @Transactional
    public void deleteCriterion(String email, String decisionId, String criterionId) {
        User user = currentUser.require(email);
        access.getOwned(decisionId, user);
        criterionRepository.delete(findCriterion(decisionId, criterionId));
    }

    // ------------------------------------------------------------------ scores

    /** Saves (or changes) this option's score for each criterion in the request. */
    @Transactional
    public List<ScoreView> setScores(String email, String decisionId, String optionId, ScoresRequest request) {
        User user = currentUser.require(email);
        access.getOwned(decisionId, user);
        findOption(decisionId, optionId);

        Map<String, ComparisonCriterion> criteria = criteriaOf(decisionId).stream()
                .collect(Collectors.toMap(ComparisonCriterion::getId, c -> c));

        Map<String, Integer> wanted = new LinkedHashMap<>();
        for (ScoreItem item : request.scores()) {
            if (!criteria.containsKey(item.criterionId())) {
                throw new BadRequestException("Criterion " + item.criterionId() + " does not belong to this decision");
            }
            wanted.put(item.criterionId(), item.score());
        }

        Map<String, OptionScore> existing = scoreRepository.findByOptionId(optionId).stream()
                .collect(Collectors.toMap(OptionScore::getCriterionId, s -> s));
        List<OptionScore> toSave = new ArrayList<>();
        wanted.forEach((criterionId, score) -> {
            OptionScore row = existing.get(criterionId);
            if (row == null) {
                row = new OptionScore();
                row.setOptionId(optionId);
                row.setCriterionId(criterionId);
            }
            row.setScore(score);
            toSave.add(row);
        });
        scoreRepository.saveAll(toSave);

        List<ScoreView> views = new ArrayList<>();
        for (OptionScore row : scoreRepository.findByOptionId(optionId)) {
            ComparisonCriterion criterion = criteria.get(row.getCriterionId());
            if (criterion != null) {
                views.add(new ScoreView(criterion.getId(), criterion.getName(), criterion.getWeight(), row.getScore()));
            }
        }
        views.sort(Comparator.comparing(ScoreView::criterionName));
        return views;
    }

    // ------------------------------------------------------------------ pros and cons

    @Transactional
    public ProConResponse addProCon(String email, String decisionId, String optionId, ProConRequest request) {
        User user = currentUser.require(email);
        access.getOwned(decisionId, user);
        findOption(decisionId, optionId);
        ProConKind kind = EnumParser.parse(ProConKind.class, request.kind(), "kind");

        OptionProCon row = new OptionProCon();
        row.setOptionId(optionId);
        row.setKind(kind.name());
        row.setContent(request.content().trim());
        return toProCon(proConRepository.save(row));
    }

    @Transactional
    public void deleteProCon(String email, String decisionId, String optionId, String itemId) {
        User user = currentUser.require(email);
        access.getOwned(decisionId, user);
        findOption(decisionId, optionId);
        OptionProCon row = proConRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Pro/con item not found"));
        if (!row.getOptionId().equals(optionId)) {
            throw new ResourceNotFoundException("Pro/con item not found");
        }
        proConRepository.delete(row);
    }

    // ------------------------------------------------------------------ ranking

    @Transactional(readOnly = true)
    public ComparisonResponse compare(String email, String decisionId) {
        User user = currentUser.require(email);
        Decision decision = access.getViewable(decisionId, user);

        List<ComparisonCriterion> criteria = criteriaOf(decisionId);
        List<DecisionOption> options = optionRepository.findByDecisionIdOrderByDisplayOrderAscCreatedAtAsc(decisionId);
        List<String> optionIds = options.stream().map(DecisionOption::getId).toList();

        Map<String, List<OptionScore>> scoresByOption = new HashMap<>();
        Map<String, List<OptionProCon>> proConsByOption = new HashMap<>();
        if (!optionIds.isEmpty()) {
            scoreRepository.findByOptionIdIn(optionIds)
                    .forEach(s -> scoresByOption.computeIfAbsent(s.getOptionId(), k -> new ArrayList<>()).add(s));
            proConRepository.findByOptionIdInOrderByCreatedAtAsc(optionIds)
                    .forEach(p -> proConsByOption.computeIfAbsent(p.getOptionId(), k -> new ArrayList<>()).add(p));
        }

        int maxScore = criteria.stream().mapToInt(c -> c.getWeight() * 10).sum();

        // First build every row with its total, then rank by total (equal totals share a rank).
        record Row(DecisionOption option, List<ScoreView> views, int total) {
        }
        List<Row> rows = new ArrayList<>();
        for (DecisionOption option : options) {
            Map<String, OptionScore> mine = scoresByOption.getOrDefault(option.getId(), List.of()).stream()
                    .collect(Collectors.toMap(OptionScore::getCriterionId, s -> s));
            List<ScoreView> views = new ArrayList<>();
            int total = 0;
            for (ComparisonCriterion criterion : criteria) {
                OptionScore score = mine.get(criterion.getId());
                if (score != null) {
                    views.add(new ScoreView(criterion.getId(), criterion.getName(),
                            criterion.getWeight(), score.getScore()));
                    total += score.getScore() * criterion.getWeight();
                }
            }
            rows.add(new Row(option, views, total));
        }
        rows.sort(Comparator.comparingInt(Row::total).reversed());

        List<OptionComparison> result = new ArrayList<>();
        int previousTotal = -1;
        int previousRank = 0;
        for (int i = 0; i < rows.size(); i++) {
            Row row = rows.get(i);
            int rank = (i > 0 && row.total() == previousTotal) ? previousRank : i + 1;
            previousTotal = row.total();
            previousRank = rank;

            List<OptionProCon> proCons = proConsByOption.getOrDefault(row.option().getId(), List.of());
            result.add(new OptionComparison(
                    row.option().getId(),
                    row.option().getName(),
                    row.option().getEstimatedCost(),
                    row.views(),
                    proCons.stream().filter(p -> "PRO".equals(p.getKind())).map(ComparisonService::toProCon).toList(),
                    proCons.stream().filter(p -> "CON".equals(p.getKind())).map(ComparisonService::toProCon).toList(),
                    row.total(),
                    maxScore,
                    maxScore == 0 ? 0.0 : NumberUtil.round1(row.total() * 100.0 / maxScore),
                    row.views().size(),
                    rank));
        }

        String winner = null;
        if (!result.isEmpty() && result.get(0).totalScore() > 0
                && (result.size() == 1 || result.get(1).rank() != 1)) {
            winner = result.get(0).optionId();
        }
        return new ComparisonResponse(decisionId, decision.getTitle(),
                criteria.stream().map(ComparisonService::toCriterion).toList(), result, winner);
    }

    // ------------------------------------------------------------------ private

    private List<ComparisonCriterion> criteriaOf(String decisionId) {
        return criterionRepository.findByDecisionIdOrderByDisplayOrderAscCreatedAtAsc(decisionId);
    }

    private ComparisonCriterion createCriterion(String decisionId, String name, CriterionType type, int weight) {
        ComparisonCriterion criterion = new ComparisonCriterion();
        criterion.setDecisionId(decisionId);
        criterion.setName(name);
        criterion.setCriterionType(type.name());
        criterion.setWeight(weight);
        criterion.setDisplayOrder((int) criterionRepository.countByDecisionId(decisionId));
        return criterionRepository.save(criterion);
    }

    private ComparisonCriterion findCriterion(String decisionId, String criterionId) {
        ComparisonCriterion criterion = criterionRepository.findById(criterionId)
                .orElseThrow(() -> new ResourceNotFoundException("Criterion not found"));
        if (!criterion.getDecisionId().equals(decisionId)) {
            throw new ResourceNotFoundException("Criterion not found");
        }
        return criterion;
    }

    private DecisionOption findOption(String decisionId, String optionId) {
        DecisionOption option = optionRepository.findById(optionId)
                .orElseThrow(() -> new ResourceNotFoundException("Option not found"));
        if (!option.getDecisionId().equals(decisionId)) {
            throw new ResourceNotFoundException("Option not found");
        }
        return option;
    }

    private static CriterionResponse toCriterion(ComparisonCriterion c) {
        return new CriterionResponse(c.getId(), c.getName(), c.getCriterionType(), c.getWeight(), c.getDisplayOrder());
    }

    private static ProConResponse toProCon(OptionProCon p) {
        return new ProConResponse(p.getId(), p.getKind(), p.getContent());
    }
}
