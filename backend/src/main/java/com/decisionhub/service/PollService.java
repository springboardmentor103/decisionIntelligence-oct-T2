package com.decisionhub.service;

import com.decisionhub.dto.PollDtos.CreatePollRequest;
import com.decisionhub.dto.PollDtos.MyChoice;
import com.decisionhub.dto.PollDtos.OptionResult;
import com.decisionhub.dto.PollDtos.PollOptionResponse;
import com.decisionhub.dto.PollDtos.PollResponse;
import com.decisionhub.dto.PollDtos.RatingItem;
import com.decisionhub.dto.PollDtos.ResultsResponse;
import com.decisionhub.dto.PollDtos.VoteRequest;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.DecisionOption;
import com.decisionhub.entity.Poll;
import com.decisionhub.entity.PollOption;
import com.decisionhub.entity.PollParticipation;
import com.decisionhub.entity.User;
import com.decisionhub.entity.Vote;
import com.decisionhub.enums.DecisionStatus;
import com.decisionhub.enums.NotificationType;
import com.decisionhub.enums.PollType;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ConflictException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.DecisionOptionRepository;
import com.decisionhub.repository.PollOptionRepository;
import com.decisionhub.repository.PollParticipationRepository;
import com.decisionhub.repository.PollRepository;
import com.decisionhub.repository.VoteRepository;
import com.decisionhub.util.EnumParser;
import com.decisionhub.util.NumberUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Polls on a decision: create, vote (single, multiple, rating), close, and live results. */
@Service
public class PollService {

    private static final int MAX_POLL_OPTIONS = 20;

    private final PollRepository pollRepository;
    private final PollOptionRepository pollOptionRepository;
    private final VoteRepository voteRepository;
    private final PollParticipationRepository participationRepository;
    private final DecisionOptionRepository decisionOptionRepository;
    private final DecisionAccessService access;
    private final CurrentUserService currentUser;
    private final NotificationService notifications;

    public PollService(PollRepository pollRepository,
                       PollOptionRepository pollOptionRepository,
                       VoteRepository voteRepository,
                       PollParticipationRepository participationRepository,
                       DecisionOptionRepository decisionOptionRepository,
                       DecisionAccessService access,
                       CurrentUserService currentUser,
                       NotificationService notifications) {
        this.pollRepository = pollRepository;
        this.pollOptionRepository = pollOptionRepository;
        this.voteRepository = voteRepository;
        this.participationRepository = participationRepository;
        this.decisionOptionRepository = decisionOptionRepository;
        this.access = access;
        this.currentUser = currentUser;
        this.notifications = notifications;
    }

    // ------------------------------------------------------------------ create / read / close

    @Transactional
    public PollResponse create(String email, String decisionId, CreatePollRequest request) {
        User user = currentUser.require(email);
        Decision decision = access.getOwned(decisionId, user);
        String status = decision.getStatus();
        if (DecisionStatus.CLOSED.name().equals(status) || DecisionStatus.DECIDED.name().equals(status)) {
            throw new BadRequestException("Cannot add a poll to a closed decision");
        }

        PollType type = EnumParser.parse(PollType.class, request.pollType(), "pollType");
        boolean anonymous = Boolean.TRUE.equals(request.anonymous());
        // An anonymous vote cannot be found again, so it cannot be changed.
        boolean allowChange = !anonymous && Boolean.TRUE.equals(request.allowVoteChange());
        if (request.closesAt() != null && !request.closesAt().isAfter(LocalDateTime.now(ZoneOffset.UTC))) {
            throw new BadRequestException("closesAt must be in the future (UTC time)");
        }

        // Labels come from the request, or from the decision's own options.
        List<String> labels = new ArrayList<>();
        List<String> linkedOptionIds = new ArrayList<>();
        if (request.optionLabels() != null && !request.optionLabels().isEmpty()) {
            Set<String> unique = new LinkedHashSet<>();
            for (String label : request.optionLabels()) {
                String clean = NumberUtil.blankToNull(label);
                if (clean == null) {
                    throw new BadRequestException("Option labels cannot be empty");
                }
                if (clean.length() > 200) {
                    throw new BadRequestException("Option labels must be at most 200 characters");
                }
                unique.add(clean);
            }
            labels.addAll(unique);
        } else {
            for (DecisionOption option : decisionOptionRepository
                    .findByDecisionIdOrderByDisplayOrderAscCreatedAtAsc(decisionId)) {
                labels.add(option.getName());
                linkedOptionIds.add(option.getId());
            }
        }
        if (labels.size() < 2) {
            throw new BadRequestException(
                    "A poll needs at least 2 options. Add options to the decision or send optionLabels");
        }
        if (labels.size() > MAX_POLL_OPTIONS) {
            throw new BadRequestException("A poll can have at most " + MAX_POLL_OPTIONS + " options");
        }

        Integer maxChoices = switch (type) {
            case SINGLE_CHOICE -> 1;
            case RATING -> null;
            case MULTIPLE_CHOICE -> {
                int limit = request.maxChoices() == null ? labels.size() : request.maxChoices();
                if (limit < 2 || limit > labels.size()) {
                    throw new BadRequestException("maxChoices must be between 2 and " + labels.size());
                }
                yield limit;
            }
        };

        Poll poll = new Poll();
        poll.setDecisionId(decisionId);
        poll.setCreatedBy(user.getId());
        poll.setQuestion(request.question().trim());
        poll.setPollType(type.name());
        poll.setAnonymous(anonymous);
        poll.setAllowVoteChange(allowChange);
        poll.setMaxChoices(maxChoices);
        poll.setClosesAt(request.closesAt());
        poll.setStatus("OPEN");
        poll = pollRepository.save(poll);

        for (int i = 0; i < labels.size(); i++) {
            PollOption option = new PollOption();
            option.setPollId(poll.getId());
            option.setLabel(labels.get(i));
            option.setDisplayOrder(i);
            // Only polls built from the decision's options keep the link (same order as the labels).
            if (!linkedOptionIds.isEmpty()) {
                option.setDecisionOptionId(linkedOptionIds.get(i));
            }
            pollOptionRepository.save(option);
        }

        // Tell the followers of an active decision that there is a new poll to vote on.
        if (DecisionStatus.ACTIVE.name().equals(decision.getStatus())) {
            notifications.notifyAll(notifications.followersOf(decision), user.getId(),
                    NotificationType.POLL_CREATED, "New poll on \"" + decision.getTitle() + "\"",
                    poll.getQuestion(), "/decisions/" + decision.getId());
        }
        return toResponse(poll, user);
    }

    @Transactional(readOnly = true)
    public List<PollResponse> listForDecision(String email, String decisionId) {
        User user = currentUser.require(email);
        access.getViewable(decisionId, user);
        return pollRepository.findByDecisionIdOrderByCreatedAtDesc(decisionId).stream()
                .map(p -> toResponse(p, user))
                .toList();
    }

    /** Polls of several decisions at once. The caller must pass only decisions the user may already see. */
    @Transactional(readOnly = true)
    public List<PollResponse> listForViewableDecisions(String email, java.util.Collection<String> decisionIds) {
        if (decisionIds.isEmpty()) {
            return List.of();
        }
        User user = currentUser.require(email);
        return pollRepository.findByDecisionIdIn(decisionIds).stream()
                .sorted(java.util.Comparator.comparing(Poll::getCreatedAt, java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder())))
                .map(p -> toResponse(p, user))
                .toList();
    }

    @Transactional(readOnly = true)
    public PollResponse get(String email, String pollId) {
        User user = currentUser.require(email);
        return toResponse(findViewablePoll(pollId, user), user);
    }

    @Transactional
    public PollResponse close(String email, String pollId) {
        User user = currentUser.require(email);
        Poll poll = findViewablePoll(pollId, user);
        Decision decision = access.getOwned(poll.getDecisionId(), user);
        if ("OPEN".equals(poll.getStatus())) {
            poll.setStatus("CLOSED");
            poll.setClosedAt(LocalDateTime.now(ZoneOffset.UTC));
            poll = pollRepository.save(poll);
            // People who voted want to know the poll is finished and the results are final.
            notifications.notifyAll(notifications.votersOf(poll.getId()), user.getId(),
                    NotificationType.POLL_CLOSED, "A poll you voted in has closed",
                    "\"" + poll.getQuestion() + "\" on \"" + decision.getTitle() + "\" is now closed.",
                    "/decisions/" + decision.getId());
        }
        return toResponse(poll, user);
    }

    @Transactional
    public void delete(String email, String pollId) {
        User user = currentUser.require(email);
        Poll poll = findViewablePoll(pollId, user);
        access.getOwned(poll.getDecisionId(), user);
        pollRepository.delete(poll);
    }

    // ------------------------------------------------------------------ voting

    @Transactional
    public ResultsResponse vote(String email, String pollId, VoteRequest request) {
        User user = currentUser.require(email);
        Poll poll = findViewablePoll(pollId, user);
        Decision decision = access.getViewable(poll.getDecisionId(), user);
        if (!DecisionStatus.ACTIVE.name().equals(decision.getStatus())) {
            throw new BadRequestException("Voting is open only while the decision is active");
        }
        if (!isOpen(poll)) {
            throw new BadRequestException("This poll is closed");
        }

        List<PollOption> options = pollOptionRepository.findByPollIdOrderByDisplayOrderAsc(pollId);
        Map<String, PollOption> optionById = options.stream()
                .collect(Collectors.toMap(PollOption::getId, Function.identity()));
        Map<String, Integer> choices = validateChoices(poll, optionById, request);

        if (participationRepository.existsByPollIdAndUserId(pollId, user.getId())) {
            if (!poll.isAllowVoteChange()) {
                throw new ConflictException("You have already voted in this poll");
            }
            voteRepository.deleteByPollIdAndUserId(pollId, user.getId());
            participationRepository.deleteByPollIdAndUserId(pollId, user.getId());
            // Make the deletes reach the database before the new rows are inserted.
            voteRepository.flush();
        }

        PollParticipation participation = new PollParticipation();
        participation.setPollId(pollId);
        participation.setUserId(user.getId());
        participationRepository.save(participation);

        for (Map.Entry<String, Integer> choice : choices.entrySet()) {
            Vote vote = new Vote();
            vote.setPollId(pollId);
            vote.setPollOptionId(choice.getKey());
            // Anonymous polls store no user id on the vote.
            vote.setUserId(poll.isAnonymous() ? null : user.getId());
            vote.setRating(choice.getValue());
            voteRepository.save(vote);
        }
        return buildResults(poll, options, user);
    }

    @Transactional(readOnly = true)
    public ResultsResponse results(String email, String pollId) {
        User user = currentUser.require(email);
        Poll poll = findViewablePoll(pollId, user);
        return buildResults(poll, pollOptionRepository.findByPollIdOrderByDisplayOrderAsc(pollId), user);
    }

    // ------------------------------------------------------------------ private

    /** Returns option id -> rating (null for choice polls) after checking the poll's rules. */
    private Map<String, Integer> validateChoices(Poll poll, Map<String, PollOption> optionById, VoteRequest request) {
        PollType type = PollType.valueOf(poll.getPollType());
        Map<String, Integer> choices = new LinkedHashMap<>();

        if (type == PollType.RATING) {
            if (request.ratings() == null || request.ratings().isEmpty()) {
                throw new BadRequestException("Send 'ratings' (optionId and rating 1 to 5) for a rating poll");
            }
            for (RatingItem item : request.ratings()) {
                requireOption(optionById, item.optionId());
                if (choices.containsKey(item.optionId())) {
                    throw new BadRequestException("Each option can be rated only once");
                }
                choices.put(item.optionId(), item.rating());
            }
            return choices;
        }

        List<String> ids = request.optionIds();
        if (ids == null || ids.isEmpty()) {
            throw new BadRequestException("Send 'optionIds' for this poll");
        }
        for (String id : ids) {
            requireOption(optionById, id);
            if (choices.containsKey(id)) {
                throw new BadRequestException("Each option can be chosen only once");
            }
            choices.put(id, null);
        }
        int limit = poll.getMaxChoices() == null ? 1 : poll.getMaxChoices();
        if (choices.size() > limit) {
            throw new BadRequestException("You can choose at most " + limit + " option(s) in this poll");
        }
        return choices;
    }

    private void requireOption(Map<String, PollOption> optionById, String optionId) {
        if (!optionById.containsKey(optionId)) {
            throw new BadRequestException("Option " + optionId + " does not belong to this poll");
        }
    }

    private Poll findViewablePoll(String pollId, User user) {
        Poll poll = pollRepository.findById(pollId)
                .orElseThrow(() -> new ResourceNotFoundException("Poll not found"));
        access.getViewable(poll.getDecisionId(), user);
        return poll;
    }

    private boolean isOpen(Poll poll) {
        return "OPEN".equals(poll.getStatus())
                && (poll.getClosesAt() == null || poll.getClosesAt().isAfter(LocalDateTime.now(ZoneOffset.UTC)));
    }

    private PollResponse toResponse(Poll poll, User viewer) {
        List<PollOptionResponse> options = pollOptionRepository.findByPollIdOrderByDisplayOrderAsc(poll.getId())
                .stream()
                .map(o -> new PollOptionResponse(o.getId(), o.getLabel(), o.getDecisionOptionId()))
                .toList();
        return new PollResponse(
                poll.getId(), poll.getDecisionId(), poll.getQuestion(), poll.getPollType(),
                poll.isAnonymous(), poll.isAllowVoteChange(), poll.getMaxChoices(),
                poll.getClosesAt(), poll.getClosedAt(), isOpen(poll) ? "OPEN" : "CLOSED",
                options, participationRepository.countByPollId(poll.getId()),
                participationRepository.existsByPollIdAndUserId(poll.getId(), viewer.getId()),
                poll.getCreatedBy(), poll.getCreatedAt());
    }

    private ResultsResponse buildResults(Poll poll, List<PollOption> options, User viewer) {
        List<Vote> votes = voteRepository.findByPollId(poll.getId());
        Map<String, List<Vote>> votesByOption = votes.stream()
                .collect(Collectors.groupingBy(Vote::getPollOptionId));
        long totalVoters = participationRepository.countByPollId(poll.getId());
        boolean rating = PollType.RATING.name().equals(poll.getPollType());

        List<OptionResult> results = new ArrayList<>();
        double best = 0;
        for (PollOption option : options) {
            List<Vote> forOption = votesByOption.getOrDefault(option.getId(), List.of());
            long count = forOption.size();
            Double percentage = null;
            Double average = null;
            double score;
            if (rating) {
                average = count == 0 ? null : NumberUtil.round1(
                        forOption.stream().mapToInt(Vote::getRating).average().orElse(0));
                score = average == null ? 0 : average;
            } else {
                percentage = totalVoters == 0 ? 0.0 : NumberUtil.round1(count * 100.0 / totalVoters);
                score = count;
            }
            best = Math.max(best, score);
            results.add(new OptionResult(option.getId(), option.getLabel(), count, percentage, average));
        }

        List<String> leading = new ArrayList<>();
        if (best > 0) {
            for (OptionResult result : results) {
                double score = rating ? (result.averageRating() == null ? 0 : result.averageRating())
                        : result.voteCount();
                if (score == best) {
                    leading.add(result.optionId());
                }
            }
        }

        boolean hasVoted = participationRepository.existsByPollIdAndUserId(poll.getId(), viewer.getId());
        List<MyChoice> mine = new ArrayList<>();
        if (hasVoted && !poll.isAnonymous()) {
            for (Vote vote : voteRepository.findByPollIdAndUserId(poll.getId(), viewer.getId())) {
                mine.add(new MyChoice(vote.getPollOptionId(), vote.getRating()));
            }
        }
        return new ResultsResponse(poll.getId(), poll.getQuestion(), poll.getPollType(),
                isOpen(poll) ? "OPEN" : "CLOSED", poll.isAnonymous(), totalVoters, votes.size(),
                results, leading, hasVoted, mine);
    }
}
