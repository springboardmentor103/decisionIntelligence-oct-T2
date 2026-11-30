package com.decisionhub.service;

import com.decisionhub.dto.DecisionDtos.CreateDecisionRequest;
import com.decisionhub.dto.DecisionDtos.DecisionResponse;
import com.decisionhub.dto.DecisionDtos.OptionRequest;
import com.decisionhub.dto.DecisionDtos.OptionResponse;
import com.decisionhub.dto.DecisionDtos.UpdateDecisionRequest;
import com.decisionhub.entity.CommunityMember;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.DecisionOption;
import com.decisionhub.entity.Poll;
import com.decisionhub.entity.SavedDecision;
import com.decisionhub.entity.User;
import com.decisionhub.enums.Category;
import com.decisionhub.enums.DecisionStatus;
import com.decisionhub.enums.NotificationType;
import com.decisionhub.enums.Visibility;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.CommunityMemberRepository;
import com.decisionhub.repository.DecisionOptionRepository;
import com.decisionhub.repository.DecisionRepository;
import com.decisionhub.repository.PollRepository;
import com.decisionhub.repository.SavedDecisionRepository;
import com.decisionhub.repository.UserRepository;
import com.decisionhub.util.EnumParser;
import com.decisionhub.util.NumberUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Decision boards: create, list, view, edit, delete, publish, save, and manage their options. */
@Service
public class DecisionService {

    private final DecisionRepository decisionRepository;
    private final DecisionOptionRepository optionRepository;
    private final SavedDecisionRepository savedRepository;
    private final PollRepository pollRepository;
    private final CommunityMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final DecisionAccessService access;
    private final CurrentUserService currentUser;
    private final NotificationService notifications;

    public DecisionService(DecisionRepository decisionRepository,
                           DecisionOptionRepository optionRepository,
                           SavedDecisionRepository savedRepository,
                           PollRepository pollRepository,
                           CommunityMemberRepository memberRepository,
                           UserRepository userRepository,
                           DecisionAccessService access,
                           CurrentUserService currentUser,
                           NotificationService notifications) {
        this.decisionRepository = decisionRepository;
        this.optionRepository = optionRepository;
        this.savedRepository = savedRepository;
        this.pollRepository = pollRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.access = access;
        this.currentUser = currentUser;
        this.notifications = notifications;
    }

    // ------------------------------------------------------------------ decisions

    @Transactional
    public DecisionResponse create(String email, CreateDecisionRequest request) {
        User user = currentUser.require(email);
        Category category = EnumParser.parse(Category.class, request.category(), "category");
        Visibility visibility = request.visibility() == null || request.visibility().isBlank()
                ? Visibility.PRIVATE
                : EnumParser.parse(Visibility.class, request.visibility(), "visibility");
        String communityId = NumberUtil.blankToNull(request.communityId());
        checkCommunity(user, visibility, communityId);

        Decision decision = new Decision();
        decision.setOwnerId(user.getId());
        decision.setTitle(request.title().trim());
        decision.setDescription(NumberUtil.blankToNull(request.description()));
        decision.setCategory(category.name());
        decision.setDecisionType(NumberUtil.blankToNull(request.decisionType()));
        decision.setVisibility(visibility.name());
        decision.setStatus(DecisionStatus.DRAFT.name());
        decision.setDeadline(request.deadline());
        decision.setCoverImageUrl(NumberUtil.blankToNull(request.coverImageUrl()));
        decision.setTags(NumberUtil.blankToNull(request.tags()));
        decision.setCommunityId(communityId);
        decision = decisionRepository.save(decision);

        if (request.options() != null) {
            int order = 0;
            for (OptionRequest optionRequest : request.options()) {
                saveNewOption(decision.getId(), optionRequest, order++);
            }
        }
        return single(decision, user);
    }

    /** scope = "explore" (default: yours plus what you may see) or "mine". */
    @Transactional(readOnly = true)
    public List<DecisionResponse> list(String email, String scope, String category, String status, String query) {
        User user = currentUser.require(email);
        String wantedCategory = category == null || category.isBlank()
                ? null : EnumParser.parse(Category.class, category, "category").name();
        String wantedStatus = status == null || status.isBlank()
                ? null : EnumParser.parse(DecisionStatus.class, status, "status").name();
        String text = query == null ? "" : query.trim().toLowerCase();

        List<Decision> candidates;
        if (scope == null || scope.isBlank() || "explore".equalsIgnoreCase(scope)) {
            candidates = exploreCandidates(user);
        } else if ("mine".equalsIgnoreCase(scope)) {
            candidates = decisionRepository.findByOwnerIdOrderByCreatedAtDesc(user.getId());
        } else {
            throw new BadRequestException("Invalid scope. Allowed values: explore, mine");
        }

        List<Decision> filtered = candidates.stream()
                .filter(d -> wantedCategory == null || wantedCategory.equals(d.getCategory()))
                .filter(d -> wantedStatus == null || wantedStatus.equals(d.getStatus()))
                .filter(d -> text.isEmpty() || matches(d, text))
                .toList();
        return summaries(filtered, user);
    }

    @Transactional(readOnly = true)
    public DecisionResponse get(String email, String decisionId) {
        User user = currentUser.require(email);
        return single(access.getViewable(decisionId, user), user);
    }

    @Transactional
    public DecisionResponse update(String email, String decisionId, UpdateDecisionRequest request) {
        User user = currentUser.require(email);
        Decision decision = access.getOwned(decisionId, user);
        if (DecisionStatus.DECIDED.name().equals(decision.getStatus())) {
            throw new BadRequestException("A decided decision can no longer be edited");
        }

        if (request.title() != null) {
            if (request.title().isBlank()) {
                throw new BadRequestException("Title cannot be empty");
            }
            decision.setTitle(request.title().trim());
        }
        if (request.description() != null) {
            decision.setDescription(NumberUtil.blankToNull(request.description()));
        }
        if (request.category() != null) {
            decision.setCategory(EnumParser.parse(Category.class, request.category(), "category").name());
        }
        if (request.decisionType() != null) {
            decision.setDecisionType(NumberUtil.blankToNull(request.decisionType()));
        }
        if (request.deadline() != null) {
            decision.setDeadline(request.deadline());
        }
        if (request.coverImageUrl() != null) {
            decision.setCoverImageUrl(NumberUtil.blankToNull(request.coverImageUrl()));
        }
        if (request.tags() != null) {
            decision.setTags(NumberUtil.blankToNull(request.tags()));
        }
        if (request.visibility() != null || request.communityId() != null) {
            Visibility visibility = request.visibility() == null
                    ? Visibility.valueOf(decision.getVisibility())
                    : EnumParser.parse(Visibility.class, request.visibility(), "visibility");
            String communityId = request.communityId() == null
                    ? decision.getCommunityId()
                    : NumberUtil.blankToNull(request.communityId());
            checkCommunity(user, visibility, communityId);
            decision.setVisibility(visibility.name());
            decision.setCommunityId(communityId);
        }
        decision = decisionRepository.save(decision);
        return single(decision, user);
    }

    @Transactional
    public void delete(String email, String decisionId) {
        User user = currentUser.require(email);
        Decision decision = access.getOwned(decisionId, user);
        decisionRepository.delete(decision);
    }

    /** Allowed moves: DRAFT to ACTIVE, ACTIVE to CLOSED or DECIDED, CLOSED to ACTIVE or DECIDED. */
    @Transactional
    public DecisionResponse changeStatus(String email, String decisionId, String newStatusText) {
        User user = currentUser.require(email);
        Decision decision = access.getOwned(decisionId, user);
        DecisionStatus from = DecisionStatus.valueOf(decision.getStatus());
        DecisionStatus to = EnumParser.parse(DecisionStatus.class, newStatusText, "status");

        boolean allowed = switch (from) {
            case DRAFT -> to == DecisionStatus.ACTIVE;
            case ACTIVE -> to == DecisionStatus.CLOSED || to == DecisionStatus.DECIDED;
            case CLOSED -> to == DecisionStatus.ACTIVE || to == DecisionStatus.DECIDED;
            case DECIDED -> false;
        };
        if (!allowed) {
            throw new BadRequestException("Cannot change status from " + from + " to " + to);
        }
        if (to == DecisionStatus.ACTIVE && optionRepository.countByDecisionId(decisionId) < 2) {
            throw new BadRequestException("Add at least 2 options before publishing a decision");
        }

        decision.setStatus(to.name());
        decision = decisionRepository.save(decision);

        if (to == DecisionStatus.CLOSED || to == DecisionStatus.DECIDED) {
            LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
            for (Poll poll : pollRepository.findByDecisionIdAndStatus(decisionId, "OPEN")) {
                poll.setStatus("CLOSED");
                poll.setClosedAt(now);
                pollRepository.save(poll);
            }
        }

        // Followers (saved it / community members) hear about every change that matters to them.
        if (to == DecisionStatus.ACTIVE || to == DecisionStatus.CLOSED || to == DecisionStatus.DECIDED) {
            String what = switch (to) {
                case ACTIVE -> "is now open for voting";
                case CLOSED -> "has been closed";
                default -> "has been decided";
            };
            notifications.notifyAll(notifications.followersOf(decision), user.getId(),
                    NotificationType.DECISION_STATUS, "\"" + decision.getTitle() + "\" " + what,
                    "Status changed from " + from + " to " + to + ".", "/decisions/" + decision.getId());
        }
        return single(decision, user);
    }

    // ------------------------------------------------------------------ saved decisions

    @Transactional
    public void save(String email, String decisionId) {
        User user = currentUser.require(email);
        access.getViewable(decisionId, user);
        if (savedRepository.findByUserIdAndDecisionId(user.getId(), decisionId).isEmpty()) {
            SavedDecision saved = new SavedDecision();
            saved.setUserId(user.getId());
            saved.setDecisionId(decisionId);
            savedRepository.save(saved);
        }
    }

    @Transactional
    public void unsave(String email, String decisionId) {
        User user = currentUser.require(email);
        savedRepository.findByUserIdAndDecisionId(user.getId(), decisionId).ifPresent(savedRepository::delete);
    }

    @Transactional(readOnly = true)
    public List<DecisionResponse> listSaved(String email) {
        User user = currentUser.require(email);
        List<String> ids = savedRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(SavedDecision::getDecisionId).toList();
        Map<String, Decision> byId = decisionRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Decision::getId, d -> d));
        List<Decision> visible = ids.stream()
                .map(byId::get)
                .filter(d -> d != null && access.canView(d, user))
                .toList();
        return summaries(visible, user);
    }

    // ------------------------------------------------------------------ options

    @Transactional
    public OptionResponse addOption(String email, String decisionId, OptionRequest request) {
        User user = currentUser.require(email);
        Decision decision = access.getOwned(decisionId, user);
        requireEditable(decision);
        int order = (int) optionRepository.countByDecisionId(decisionId);
        return toOption(saveNewOption(decisionId, request, order));
    }

    /** Send the whole option: every field you leave out is cleared (except the name, which is required). */
    @Transactional
    public OptionResponse updateOption(String email, String decisionId, String optionId, OptionRequest request) {
        User user = currentUser.require(email);
        Decision decision = access.getOwned(decisionId, user);
        requireEditable(decision);
        DecisionOption option = findOption(decisionId, optionId);
        applyOption(option, request);
        return toOption(optionRepository.save(option));
    }

    @Transactional
    public void deleteOption(String email, String decisionId, String optionId) {
        User user = currentUser.require(email);
        Decision decision = access.getOwned(decisionId, user);
        requireEditable(decision);
        DecisionOption option = findOption(decisionId, optionId);
        if (DecisionStatus.ACTIVE.name().equals(decision.getStatus())
                && optionRepository.countByDecisionId(decisionId) <= 2) {
            throw new BadRequestException("An active decision needs at least 2 options");
        }
        optionRepository.delete(option);
    }

    // ------------------------------------------------------------------ helpers shared with other services

    /** Builds list-style responses (no options) for any list of decisions. */
    @Transactional(readOnly = true)
    public List<DecisionResponse> summaries(List<Decision> decisions, User viewer) {
        return build(decisions, viewer, false);
    }

    // ------------------------------------------------------------------ private

    private List<Decision> exploreCandidates(User user) {
        Map<String, Decision> merged = new LinkedHashMap<>();
        decisionRepository.findByOwnerIdOrderByCreatedAtDesc(user.getId()).forEach(d -> merged.put(d.getId(), d));
        decisionRepository.findByVisibilityAndStatusNotOrderByCreatedAtDesc(
                Visibility.PUBLIC.name(), DecisionStatus.DRAFT.name()).forEach(d -> merged.put(d.getId(), d));

        List<String> communityIds = memberRepository.findByUserId(user.getId()).stream()
                .map(CommunityMember::getCommunityId).toList();
        if (!communityIds.isEmpty()) {
            decisionRepository.findByVisibilityAndCommunityIdInAndStatusNotOrderByCreatedAtDesc(
                    Visibility.COMMUNITY.name(), communityIds, DecisionStatus.DRAFT.name())
                    .forEach(d -> merged.put(d.getId(), d));
        }
        return merged.values().stream()
                .sorted(Comparator.comparing(Decision::getCreatedAt).reversed())
                .toList();
    }

    private boolean matches(Decision d, String text) {
        return contains(d.getTitle(), text) || contains(d.getDescription(), text) || contains(d.getTags(), text);
    }

    private boolean contains(String value, String text) {
        return value != null && value.toLowerCase().contains(text);
    }

    private void checkCommunity(User user, Visibility visibility, String communityId) {
        if (visibility == Visibility.COMMUNITY && communityId == null) {
            throw new BadRequestException("communityId is required when visibility is COMMUNITY");
        }
        if (communityId != null && !memberRepository.existsByCommunityIdAndUserId(communityId, user.getId())) {
            throw new BadRequestException("You are not a member of that community");
        }
    }

    private void requireEditable(Decision decision) {
        String status = decision.getStatus();
        if (DecisionStatus.CLOSED.name().equals(status) || DecisionStatus.DECIDED.name().equals(status)) {
            throw new BadRequestException("Options cannot be changed after a decision is closed");
        }
    }

    private DecisionOption findOption(String decisionId, String optionId) {
        DecisionOption option = optionRepository.findById(optionId)
                .orElseThrow(() -> new ResourceNotFoundException("Option not found"));
        if (!option.getDecisionId().equals(decisionId)) {
            throw new ResourceNotFoundException("Option not found");
        }
        return option;
    }

    private DecisionOption saveNewOption(String decisionId, OptionRequest request, int order) {
        DecisionOption option = new DecisionOption();
        option.setDecisionId(decisionId);
        option.setDisplayOrder(order);
        applyOption(option, request);
        return optionRepository.save(option);
    }

    private void applyOption(DecisionOption option, OptionRequest request) {
        option.setName(request.name().trim());
        option.setDescription(NumberUtil.blankToNull(request.description()));
        option.setImageUrl(NumberUtil.blankToNull(request.imageUrl()));
        option.setEstimatedCost(request.estimatedCost());
        option.setBenefits(NumberUtil.blankToNull(request.benefits()));
        option.setRisks(NumberUtil.blankToNull(request.risks()));
        option.setTimeRequired(NumberUtil.blankToNull(request.timeRequired()));
        option.setConvenience(NumberUtil.blankToNull(request.convenience()));
        option.setNotes(NumberUtil.blankToNull(request.notes()));
    }

    private DecisionResponse single(Decision decision, User viewer) {
        return build(List.of(decision), viewer, true).get(0);
    }

    private List<DecisionResponse> build(List<Decision> decisions, User viewer, boolean withOptions) {
        if (decisions.isEmpty()) {
            return List.of();
        }
        List<String> ids = decisions.stream().map(Decision::getId).toList();

        Map<String, List<DecisionOption>> optionsByDecision = optionRepository
                .findByDecisionIdInOrderByDisplayOrderAscCreatedAtAsc(ids).stream()
                .collect(Collectors.groupingBy(DecisionOption::getDecisionId));

        Set<String> ownerIds = new HashSet<>();
        decisions.forEach(d -> ownerIds.add(d.getOwnerId()));
        Map<String, String> ownerNames = new HashMap<>();
        userRepository.findAllById(ownerIds).forEach(u -> ownerNames.put(u.getId(), u.getFullName()));

        Set<String> savedIds = savedRepository.findByUserIdAndDecisionIdIn(viewer.getId(), ids).stream()
                .map(SavedDecision::getDecisionId).collect(Collectors.toSet());

        return decisions.stream().map(d -> {
            List<DecisionOption> options = optionsByDecision.getOrDefault(d.getId(), List.of());
            return new DecisionResponse(
                    d.getId(), d.getTitle(), d.getDescription(), d.getCategory(), d.getDecisionType(),
                    d.getVisibility(), d.getStatus(), d.getDeadline(), d.getCoverImageUrl(), d.getTags(),
                    d.getCommunityId(), d.getOwnerId(), ownerNames.get(d.getOwnerId()),
                    d.getOwnerId().equals(viewer.getId()), savedIds.contains(d.getId()),
                    options.size(),
                    withOptions ? options.stream().map(DecisionService::toOption).toList() : null,
                    d.getCreatedAt(), d.getUpdatedAt());
        }).toList();
    }

    private static OptionResponse toOption(DecisionOption o) {
        return new OptionResponse(o.getId(), o.getName(), o.getDescription(), o.getImageUrl(),
                o.getEstimatedCost(), o.getBenefits(), o.getRisks(), o.getTimeRequired(),
                o.getConvenience(), o.getNotes(), o.getDisplayOrder());
    }
}
