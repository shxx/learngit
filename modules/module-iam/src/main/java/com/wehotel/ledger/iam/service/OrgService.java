package com.wehotel.ledger.iam.service;

import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.error.FieldErrorItem;
import com.wehotel.ledger.iam.entity.OrgNode;
import com.wehotel.ledger.iam.repository.OrgNodeRepository;
import com.wehotel.ledger.iam.spi.OrgNodeUsagePort;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * 契约 2.1~2.4 组织树（三级：REGION / CITY / STORE，org_path 前缀即数据范围）。
 */
@Service
public class OrgService {

    private static final Map<String, Integer> LEVEL_BY_NAME = Map.of(
            "REGION", OrgNode.LEVEL_REGION,
            "CITY", OrgNode.LEVEL_CITY,
            "STORE", OrgNode.LEVEL_STORE);
    private static final Map<Integer, String> NAME_BY_LEVEL = Map.of(
            OrgNode.LEVEL_REGION, "REGION",
            OrgNode.LEVEL_CITY, "CITY",
            OrgNode.LEVEL_STORE, "STORE");

    public record OrgTreeNode(String id, String name, String level, String parentId,
                              String orgPath, String storeCode, List<OrgTreeNode> children) {
    }

    public record OrgCreate(Long parentId, String name, String level) {
    }

    public record OrgUpdate(String name) {
    }

    private final OrgNodeRepository orgNodeRepository;
    private final AuditRecorder auditRecorder;
    private final ObjectProvider<OrgNodeUsagePort> usagePort;

    public OrgService(OrgNodeRepository orgNodeRepository, AuditRecorder auditRecorder,
                      ObjectProvider<OrgNodeUsagePort> usagePort) {
        this.orgNodeRepository = orgNodeRepository;
        this.auditRecorder = auditRecorder;
        this.usagePort = usagePort;
    }

    public List<OrgTreeNode> tree() {
        List<OrgNode> all = orgNodeRepository.findAllByOrderByLevelAscSortNoAscIdAsc();
        Map<Long, List<OrgNode>> byParent = new LinkedHashMap<>();
        List<OrgNode> roots = new ArrayList<>();
        for (OrgNode node : all) {
            if (node.getParentId() == null) {
                roots.add(node);
            } else {
                byParent.computeIfAbsent(node.getParentId(), key -> new ArrayList<>()).add(node);
            }
        }
        return roots.stream().map(node -> toTree(node, byParent)).toList();
    }

    public OrgNode requireOrg(Long orgId) {
        return orgNodeRepository.findById(orgId)
                .orElseThrow(() -> new BizException(ErrorCode.NOT_FOUND));
    }

    public String pathOf(Long orgId) {
        return requireOrg(orgId).getPath();
    }

    @Transactional
    public Map<String, Object> create(OrgCreate request) {
        if (!StringUtils.hasText(request.name())) {
            throw invalid("name", "组织名称不能为空");
        }
        Integer level = LEVEL_BY_NAME.get(request.level());
        if (level == null) {
            throw invalid("level", "层级仅允许 REGION / CITY / STORE");
        }
        String code = "ORG" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        OrgNode node = new OrgNode();
        node.setCode(code);
        node.setName(request.name().trim());
        node.setLevel(level);
        node.setParentId(request.parentId());
        if (request.parentId() == null) {
            if (level != OrgNode.LEVEL_REGION) {
                throw invalid("level", "仅大区可作为根节点");
            }
            node.setPath(code);
        } else {
            OrgNode parent = requireOrg(request.parentId());
            if (parent.getLevel() >= OrgNode.LEVEL_STORE) {
                throw invalid("parent_id", "组织层级最多三级");
            }
            if (parent.getLevel() + 1 != level) {
                throw invalid("level", "层级须为父节点下一级");
            }
            node.setPath(parent.getPath() + "/" + code);
        }
        node.setStatus("ACTIVE");
        node.setSortNo(0);
        node.setSource("LOCAL");
        node.setCreatedAt(LocalDateTime.now());
        node.setUpdatedAt(LocalDateTime.now());
        orgNodeRepository.save(node);
        auditRecorder.record(AuditEntry.of("ORG_CREATE", "ORG", String.valueOf(node.getId()), null,
                Map.of("name", node.getName(), "level", NAME_BY_LEVEL.get(level))));
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("id", String.valueOf(node.getId()));
        data.put("org_path", node.getPath());
        return data;
    }

    @Transactional
    public Map<String, Object> update(Long id, OrgUpdate request) {
        if (!StringUtils.hasText(request.name())) {
            throw invalid("name", "组织名称不能为空");
        }
        OrgNode node = requireOrg(id);
        node.setName(request.name().trim());
        node.setUpdatedAt(LocalDateTime.now());
        orgNodeRepository.save(node);
        auditRecorder.record(AuditEntry.of("ORG_UPDATE", "ORG", String.valueOf(id), null,
                Map.of("name", node.getName())));
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("id", String.valueOf(id));
        data.put("name", node.getName());
        return data;
    }

    @Transactional
    public void delete(Long id) {
        OrgNode node = requireOrg(id);
        if (orgNodeRepository.existsByParentId(id)) {
            throw new BizException(ErrorCode.ORG_HAS_STORE);
        }
        OrgNodeUsagePort port = usagePort.getIfAvailable();
        if (port != null && port.countStoresByOrg(id) > 0) {
            throw new BizException(ErrorCode.ORG_HAS_STORE);
        }
        orgNodeRepository.delete(node);
        auditRecorder.record(AuditEntry.of("ORG_DELETE", "ORG", String.valueOf(id), null,
                Map.of("name", node.getName(), "path", node.getPath())));
    }

    private OrgTreeNode toTree(OrgNode node, Map<Long, List<OrgNode>> byParent) {
        List<OrgTreeNode> children = byParent.getOrDefault(node.getId(), List.of()).stream()
                .map(child -> toTree(child, byParent))
                .toList();
        return new OrgTreeNode(
                String.valueOf(node.getId()),
                node.getName(),
                NAME_BY_LEVEL.getOrDefault(node.getLevel(), String.valueOf(node.getLevel())),
                node.getParentId() == null ? null : String.valueOf(node.getParentId()),
                node.getPath(),
                node.getStoreCode(),
                children);
    }

    private BizException invalid(String field, String reason) {
        return new BizException(ErrorCode.PARAM_INVALID, "参数校验失败",
                Map.of("field_errors", List.of(new FieldErrorItem(field, reason))));
    }
}
