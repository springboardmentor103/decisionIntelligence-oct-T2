package com.decisionhub.service;

import com.decisionhub.dto.CommunityDtos.CommunityResponse;
import com.decisionhub.dto.CommunityDtos.CreateCommunityRequest;
import com.decisionhub.dto.CommunityDtos.MemberResponse;
import com.decisionhub.dto.DecisionDtos.DecisionResponse;
import com.decisionhub.entity.Community;
import com.decisionhub.entity.CommunityMember;
import com.decisionhub.entity.Decision;
import com.decisionhub.entity.User;
import com.decisionhub.enums.Category;
import com.decisionhub.enums.CommunityRole;
import com.decisionhub.exception.BadRequestException;
import com.decisionhub.exception.ConflictException;
import com.decisionhub.exception.ResourceNotFoundException;
import com.decisionhub.repository.CommunityMemberRepository;
import com.decisionhub.repository.CommunityRepository;
import com.decisionhub.repository.DecisionRepository;
import com.decisionhub.repository.UserRepository;
import com.decisionhub.util.EnumParser;
import com.decisionhub.util.NumberUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Communities: create, browse, join, leave, members and the decisions shared inside them. */
@Service
public class CommunityService {

    private final CommunityRepository communityRepository;
    private final CommunityMemberRepository memberRepository;
    private final DecisionRepository decisionRepository;
    private final UserRepository userRepository;
    private final DecisionAccessService access;
    private final DecisionService decisionService;
    private final CurrentUserService currentUser;
    private final RoleAccessService roles;

    public CommunityService(CommunityRepository communityRepository,
                            CommunityMemberRepository memberRepository,
                            DecisionRepository decisionRepository,
                            UserRepository userRepository,
                            DecisionAccessService access,
                            DecisionService decisionService,
                            CurrentUserService currentUser,
                            RoleAccessService roles) {
        this.communityRepository = communityRepository;
        this.memberRepository = memberRepository;
        this.decisionRepository = decisionRepository;
        this.userRepository = userRepository;
        this.access = access;
        this.decisionService = decisionService;
        this.currentUser = currentUser;
        this.roles = roles;
    }

    /**
     * Deletes a community. Only its creator or a site admin may do it. Members and invitations go with it;
     * decisions that were posted in it are kept and become private decisions of their owners.
     */
    @Transactional
    public void delete(String email, String communityId) {
        User user = currentUser.require(email);
        Community community = communityRepository.findById(communityId)
                .orElseThrow(() -> new ResourceNotFoundException("Community not found"));
        if (!community.getCreatorId().equals(user.getId()) && !roles.isSiteAdmin(user)) {
            throw new org.springframework.security.access.AccessDeniedException("Only the creator or an admin can delete this community");
        }
        List<Decision> posted = decisionRepository.findByCommunityIdOrderByCreatedAtDesc(communityId);
        for (Decision d : posted) {
            d.setCommunityId(null);
            if ("COMMUNITY".equals(d.getVisibility())) {
                d.setVisibility("PRIVATE");
            }
        }
        decisionRepository.saveAll(posted);
        decisionRepository.flush();
        communityRepository.delete(community);
    }

    @Transactional
    public CommunityResponse create(String email, CreateCommunityRequest request) {
        User user = currentUser.require(email);
        String name = request.name().trim();
        if (communityRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("A community named '" + name + "' already exists");
        }
        Category category = EnumParser.parse(Category.class, request.category(), "category");

        Community community = new Community();
        community.setName(name);
        community.setDescription(NumberUtil.blankToNull(request.description()));
        community.setCategory(category.name());
        community.setCreatorId(user.getId());
        community.setPrivateCommunity(Boolean.TRUE.equals(request.privateCommunity()));
        community = communityRepository.save(community);

        memberRepository.save(new CommunityMember(community.getId(), user.getId(), CommunityRole.ADMIN.name()));
        return build(List.of(community), user).get(0);
    }

    /** scope = "all" (default: public communities plus private ones you belong to) or "mine". */
    @Transactional(readOnly = true)
    public List<CommunityResponse> list(String email, String scope, String category, String query) {
        User user = currentUser.require(email);
        String wantedCategory = category == null || category.isBlank()
                ? null : EnumParser.parse(Category.class, category, "category").name();
        String text = query == null ? "" : query.trim().toLowerCase();
        boolean onlyMine;
        if (scope == null || scope.isBlank() || "all".equalsIgnoreCase(scope)) {
            onlyMine = false;
        } else if ("mine".equalsIgnoreCase(scope)) {
            onlyMine = true;
        } else {
            throw new BadRequestException("Invalid scope. Allowed values: all, mine");
        }

        Map<String, String> myRoles = rolesOf(user);
        List<Community> visible = communityRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(c -> myRoles.containsKey(c.getId()) || (!onlyMine && !c.isPrivateCommunity()))
                .filter(c -> wantedCategory == null || wantedCategory.equals(c.getCategory()))
                .filter(c -> text.isEmpty() || c.getName().toLowerCase().contains(text)
                        || (c.getDescription() != null && c.getDescription().toLowerCase().contains(text)))
                .toList();
        return build(visible, user);
    }

    @Transactional(readOnly = true)
    public CommunityResponse get(String email, String communityId) {
        User user = currentUser.require(email);
        return build(List.of(findVisible(communityId, user)), user).get(0);
    }

    @Transactional
    public CommunityResponse join(String email, String communityId) {
        User user = currentUser.require(email);
        Community community = findVisible(communityId, user);
        if (memberRepository.existsByCommunityIdAndUserId(communityId, user.getId())) {
            throw new ConflictException("You are already a member of this community");
        }
        if (community.isPrivateCommunity()) {
            throw new BadRequestException("This community is private. Ask an admin to add you");
        }
        memberRepository.save(new CommunityMember(communityId, user.getId(), CommunityRole.MEMBER.name()));
        return build(List.of(community), user).get(0);
    }

    @Transactional
    public void leave(String email, String communityId) {
        User user = currentUser.require(email);
        Community community = communityRepository.findById(communityId)
                .orElseThrow(() -> new ResourceNotFoundException("Community not found"));
        CommunityMember member = memberRepository.findByCommunityIdAndUserId(communityId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("You are not a member of this community"));
        if (community.getCreatorId().equals(user.getId())) {
            throw new BadRequestException("The creator cannot leave their own community");
        }
        memberRepository.delete(member);
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> members(String email, String communityId) {
        User user = currentUser.require(email);
        findVisible(communityId, user);
        List<CommunityMember> members = memberRepository.findByCommunityId(communityId);
        Map<String, String> names = new HashMap<>();
        userRepository.findAllById(members.stream().map(CommunityMember::getUserId).toList())
                .forEach(u -> names.put(u.getId(), u.getFullName()));
        return members.stream()
                .sorted(Comparator.comparing(CommunityMember::getCreatedAt))
                .map(m -> new MemberResponse(m.getUserId(), names.get(m.getUserId()), m.getRole(), m.getCreatedAt()))
                .toList();
    }

    /** Decisions shared with this community that the viewer is allowed to see. */
    @Transactional(readOnly = true)
    public List<DecisionResponse> decisions(String email, String communityId) {
        User user = currentUser.require(email);
        findVisible(communityId, user);
        List<Decision> visible = decisionRepository.findByCommunityIdOrderByCreatedAtDesc(communityId).stream()
                .filter(d -> access.canView(d, user))
                .toList();
        return decisionService.summaries(visible, user);
    }

    // ------------------------------------------------------------------ private

    /** Private communities look like they do not exist to people who are not members. */
    private Community findVisible(String communityId, User user) {
        Community community = communityRepository.findById(communityId)
                .orElseThrow(() -> new ResourceNotFoundException("Community not found"));
        if (community.isPrivateCommunity()
                && !memberRepository.existsByCommunityIdAndUserId(communityId, user.getId())) {
            throw new ResourceNotFoundException("Community not found");
        }
        return community;
    }

    private Map<String, String> rolesOf(User user) {
        return memberRepository.findByUserId(user.getId()).stream()
                .collect(Collectors.toMap(CommunityMember::getCommunityId, CommunityMember::getRole));
    }

    private List<CommunityResponse> build(List<Community> communities, User viewer) {
        if (communities.isEmpty()) {
            return List.of();
        }
        List<String> ids = communities.stream().map(Community::getId).toList();
        Map<String, Long> counts = memberRepository.findByCommunityIdIn(ids).stream()
                .collect(Collectors.groupingBy(CommunityMember::getCommunityId, Collectors.counting()));
        Map<String, String> myRoles = rolesOf(viewer);

        Collection<String> creatorIds = communities.stream().map(Community::getCreatorId).distinct().toList();
        Map<String, String> creatorNames = new HashMap<>();
        userRepository.findAllById(creatorIds).forEach(u -> creatorNames.put(u.getId(), u.getFullName()));

        return communities.stream()
                .map(c -> new CommunityResponse(
                        c.getId(), c.getName(), c.getDescription(), c.getCategory(),
                        c.isPrivateCommunity(), counts.getOrDefault(c.getId(), 0L), myRoles.get(c.getId()),
                        c.getCreatorId(), creatorNames.get(c.getCreatorId()), c.getCreatedAt()))
                .toList();
    }
}
