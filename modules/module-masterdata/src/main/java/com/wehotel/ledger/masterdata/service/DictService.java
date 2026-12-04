package com.wehotel.ledger.masterdata.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.error.FieldErrorItem;
import com.wehotel.ledger.masterdata.entity.DictItem;
import com.wehotel.ledger.masterdata.repository.DictItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 字典维护（契约 3.x）。列表读缓存（≤60s，架构 §6.2），写操作失效对应类型缓存。
 */
@Service
public class DictService {

    public static final Set<String> TYPES = Set.of(
            "brand", "business_mode", "city", "business_area", "star_level",
            "license_type", "contract_type", "ext_system");

    public record ItemView(Long id, String type, String code, String name, int sort, String status,
                           Map<String, Object> extra) {
    }

    public record CreateRequest(String code, String name, Integer sort, Map<String, Object> extra) {
    }

    public record UpdateRequest(String name, Integer sort, String status) {
    }

    private final DictItemRepository dictItemRepository;
    private final AuditRecorder auditRecorder;
    private final ObjectMapper objectMapper;
    private final Cache<String, List<ItemView>> cache = Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofSeconds(60))
            .maximumSize(64)
            .build();

    public DictService(DictItemRepository dictItemRepository, AuditRecorder auditRecorder,
                       ObjectMapper objectMapper) {
        this.dictItemRepository = dictItemRepository;
        this.auditRecorder = auditRecorder;
        this.objectMapper = objectMapper;
    }

    public List<ItemView> list(String type, boolean includeDisabled) {
        requireType(type);
        String key = type + ":" + includeDisabled;
        return cache.get(key, ignored -> load(type, includeDisabled));
    }

    @Transactional
    public ItemView create(String type, CreateRequest request) {
        requireType(type);
        if (!StringUtils.hasText(request.code())) {
            throw invalid("code", "编码不能为空");
        }
        if (!StringUtils.hasText(request.name())) {
            throw invalid("name", "名称不能为空");
        }
        if (dictItemRepository.findByTypeAndCode(type, request.code().trim()).isPresent()) {
            throw new BizException(ErrorCode.CODE_DUPLICATED);
        }
        DictItem item = new DictItem();
        item.setType(type);
        item.setCode(request.code().trim());
        item.setName(request.name().trim());
        item.setSortNo(request.sort() == null ? nextSort(type) : request.sort());
        item.setStatus(DictItem.STATUS_ENABLED);
        item.setExtraJson(writeExtra(request.extra()));
        item.setCreatedAt(LocalDateTime.now());
        item.setUpdatedAt(LocalDateTime.now());
        dictItemRepository.save(item);
        invalidate(type);
        auditRecorder.record(AuditEntry.of("DICT_CREATE", "DICT", String.valueOf(item.getId()), null,
                Map.of("type", type, "code", item.getCode(), "name", item.getName())));
        return toView(item);
    }

    @Transactional
    public ItemView update(String type, Long id, UpdateRequest request) {
        requireType(type);
        DictItem item = dictItemRepository.findByIdAndType(id, type)
                .orElseThrow(() -> new BizException(ErrorCode.NOT_FOUND));
        if (StringUtils.hasText(request.name())) {
            item.setName(request.name().trim());
        }
        if (request.sort() != null) {
            item.setSortNo(request.sort());
        }
        if (StringUtils.hasText(request.status())) {
            if (!DictItem.STATUS_ENABLED.equals(request.status())
                    && !DictItem.STATUS_DISABLED.equals(request.status())) {
                throw invalid("status", "状态仅允许 ENABLED / DISABLED");
            }
            item.setStatus(request.status());
        }
        item.setUpdatedAt(LocalDateTime.now());
        dictItemRepository.save(item);
        invalidate(type);
        auditRecorder.record(AuditEntry.of("DICT_UPDATE", "DICT", String.valueOf(item.getId()), null,
                Map.of("type", type, "code", item.getCode())));
        return toView(item);
    }

    /** 供门店模块校验字典引用合法性（brand / business_mode 等）。 */
    public boolean isEnabled(String type, String code) {
        if (!TYPES.contains(type) || !StringUtils.hasText(code)) {
            return false;
        }
        return dictItemRepository.findByTypeAndCode(type, code)
                .map(item -> DictItem.STATUS_ENABLED.equals(item.getStatus()))
                .orElse(false);
    }

    private List<ItemView> load(String type, boolean includeDisabled) {
        List<DictItem> items = includeDisabled
                ? dictItemRepository.findByTypeOrderBySortNoAscIdAsc(type)
                : dictItemRepository.findByTypeAndStatusOrderBySortNoAscIdAsc(type, DictItem.STATUS_ENABLED);
        return items.stream().map(this::toView).toList();
    }

    private ItemView toView(DictItem item) {
        return new ItemView(item.getId(), item.getType(), item.getCode(), item.getName(), item.getSortNo(),
                item.getStatus(), readExtra(item.getExtraJson()));
    }

    private int nextSort(String type) {
        return dictItemRepository.findByTypeOrderBySortNoAscIdAsc(type).stream()
                .mapToInt(DictItem::getSortNo).max().orElse(0) + 10;
    }

    private void invalidate(String type) {
        cache.invalidate(type + ":true");
        cache.invalidate(type + ":false");
    }

    private void requireType(String type) {
        if (!TYPES.contains(type)) {
            throw invalid("type", "不支持的字典类型");
        }
    }

    private String writeExtra(Map<String, Object> extra) {
        if (extra == null || extra.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(extra);
        } catch (JsonProcessingException e) {
            throw invalid("extra", "扩展属性格式不正确");
        }
    }

    private Map<String, Object> readExtra(String json) {
        if (!StringUtils.hasText(json)) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<LinkedHashMap<String, Object>>() {
            });
        } catch (JsonProcessingException e) {
            return Map.of();
        }
    }

    private BizException invalid(String field, String reason) {
        return new BizException(ErrorCode.PARAM_INVALID, "参数校验失败",
                Map.of("field_errors", List.of(new FieldErrorItem(field, reason))));
    }
}
