package com.wehotel.ledger.masterdata.service;

import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.error.FieldErrorItem;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.masterdata.entity.Store;
import com.wehotel.ledger.masterdata.entity.StoreExtMapping;
import com.wehotel.ledger.masterdata.repository.StoreExtMappingRepository;
import com.wehotel.ledger.masterdata.repository.StoreRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 门店外部编码映射（契约 5.x）。外部码冲突由数据库唯一约束硬阻断，返回 40902 并回填占用门店。
 */
@Service
public class MappingService {

    private static final int ACTIVE = 1;

    public record MappingView(Long id, String storeCode, String systemCode, String extCode,
                              String createdBy, LocalDateTime createdAt, LocalDateTime updatedAt) {
    }

    public record CreateRequest(String systemCode, String extCode) {
    }

    public record UpdateRequest(String extCode, String reason) {
    }

    private final StoreExtMappingRepository mappingRepository;
    private final StoreRepository storeRepository;
    private final DictService dictService;
    private final AuditRecorder auditRecorder;

    public MappingService(StoreExtMappingRepository mappingRepository, StoreRepository storeRepository,
                          DictService dictService, AuditRecorder auditRecorder) {
        this.mappingRepository = mappingRepository;
        this.storeRepository = storeRepository;
        this.dictService = dictService;
        this.auditRecorder = auditRecorder;
    }

    public List<MappingView> list(String storeCode) {
        Store store = requireStore(storeCode);
        checkScope(store);
        return mappingRepository.findByStoreCodeAndActiveFlagOrderByIdAsc(storeCode, ACTIVE).stream()
                .map(this::toView).toList();
    }

    @Transactional
    public MappingView create(String storeCode, CreateRequest request) {
        Store store = requireStore(storeCode);
        checkScope(store);
        if (!StringUtils.hasText(request.systemCode())) {
            throw invalid("system_code", "外部系统不能为空");
        }
        if (!StringUtils.hasText(request.extCode())) {
            throw invalid("ext_code", "外部编码不能为空");
        }
        if (!dictService.isEnabled("ext_system", request.systemCode())) {
            throw invalid("system_code", "外部系统未配置或已停用");
        }
        ensureNotOccupied(request.systemCode(), request.extCode(), null);

        StoreExtMapping mapping = new StoreExtMapping();
        mapping.setStoreCode(storeCode);
        mapping.setSystemCode(request.systemCode().trim());
        mapping.setExtCode(request.extCode().trim());
        mapping.setActiveFlag(ACTIVE);
        mapping.setCreatedBy(currentOperator());
        mapping.setCreatedAt(LocalDateTime.now());
        mapping.setUpdatedAt(LocalDateTime.now());
        mappingRepository.save(mapping);
        auditRecorder.record(AuditEntry.of("MAP_CREATE", "STORE_EXT_MAPPING", String.valueOf(mapping.getId()),
                storeCode, Map.of("system_code", mapping.getSystemCode(), "ext_code", mapping.getExtCode())));
        return toView(mapping);
    }

    @Transactional
    public MappingView update(Long id, UpdateRequest request) {
        StoreExtMapping mapping = mappingRepository.findByIdAndActiveFlag(id, ACTIVE)
                .orElseThrow(() -> new BizException(ErrorCode.NOT_FOUND));
        Store store = requireStore(mapping.getStoreCode());
        checkScope(store);
        if (!StringUtils.hasText(request.extCode())) {
            throw invalid("ext_code", "外部编码不能为空");
        }
        if (!StringUtils.hasText(request.reason())) {
            throw invalid("reason", "修改原因不能为空");
        }
        ensureNotOccupied(mapping.getSystemCode(), request.extCode(), mapping.getId());
        String before = mapping.getExtCode();
        mapping.setExtCode(request.extCode().trim());
        mapping.setReason(request.reason().trim());
        mapping.setUpdatedAt(LocalDateTime.now());
        mappingRepository.save(mapping);
        auditRecorder.record(AuditEntry.of("MAP_UPDATE", "STORE_EXT_MAPPING", String.valueOf(id),
                mapping.getStoreCode(), Map.of("before", before, "after", mapping.getExtCode(),
                        "reason", request.reason())));
        return toView(mapping);
    }

    @Transactional
    public void delete(Long id, String reason) {
        StoreExtMapping mapping = mappingRepository.findByIdAndActiveFlag(id, ACTIVE)
                .orElseThrow(() -> new BizException(ErrorCode.NOT_FOUND));
        Store store = requireStore(mapping.getStoreCode());
        checkScope(store);
        if (!StringUtils.hasText(reason)) {
            throw invalid("reason", "删除原因不能为空");
        }
        mapping.setActiveFlag(null);
        mapping.setReason(reason.trim());
        mapping.setUpdatedAt(LocalDateTime.now());
        mappingRepository.save(mapping);
        auditRecorder.record(AuditEntry.of("MAP_DELETE", "STORE_EXT_MAPPING", String.valueOf(id),
                mapping.getStoreCode(), Map.of("system_code", mapping.getSystemCode(),
                        "ext_code", mapping.getExtCode(), "reason", reason)));
    }

    private void ensureNotOccupied(String systemCode, String extCode, Long selfId) {
        mappingRepository.findBySystemCodeAndExtCodeAndActiveFlag(systemCode, extCode.trim(), ACTIVE)
                .filter(existing -> !existing.getId().equals(selfId))
                .ifPresent(existing -> {
                    Map<String, Object> data = new LinkedHashMap<>();
                    data.put("occupied_store_code", existing.getStoreCode());
                    throw new BizException(ErrorCode.EXT_CODE_OCCUPIED,
                            ErrorCode.EXT_CODE_OCCUPIED.defaultMessage(), data);
                });
    }

    private Store requireStore(String storeCode) {
        return storeRepository.findByCodeAndDeletedFlag(storeCode, 0)
                .orElseThrow(() -> new BizException(ErrorCode.NOT_FOUND));
    }

    private void checkScope(Store store) {
        UserContext user = CurrentUserHolder.require();
        if (!user.dataScope().allows(store.getOrgPath())) {
            throw new BizException(ErrorCode.DATA_SCOPE_DENIED);
        }
    }

    private String currentOperator() {
        UserContext user = CurrentUserHolder.currentOrNull();
        return user == null ? "system" : user.accountName();
    }

    private MappingView toView(StoreExtMapping mapping) {
        return new MappingView(mapping.getId(), mapping.getStoreCode(), mapping.getSystemCode(),
                mapping.getExtCode(), mapping.getCreatedBy(), mapping.getCreatedAt(), mapping.getUpdatedAt());
    }

    private BizException invalid(String field, String reason) {
        return new BizException(ErrorCode.PARAM_INVALID, "参数校验失败",
                Map.of("field_errors", List.of(new FieldErrorItem(field, reason))));
    }
}
