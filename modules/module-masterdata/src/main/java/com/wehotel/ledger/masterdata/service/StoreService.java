package com.wehotel.ledger.masterdata.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wehotel.ledger.common.audit.AuditEntry;
import com.wehotel.ledger.common.audit.AuditRecorder;
import com.wehotel.ledger.common.audit.FieldChange;
import com.wehotel.ledger.common.crypto.SensitiveDataCodec;
import com.wehotel.ledger.common.distribution.OutboxWriter;
import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;
import com.wehotel.ledger.common.error.FieldErrorItem;
import com.wehotel.ledger.common.security.CurrentUserHolder;
import com.wehotel.ledger.common.security.SensitiveFields;
import com.wehotel.ledger.common.security.UserContext;
import com.wehotel.ledger.iam.entity.OrgNode;
import com.wehotel.ledger.iam.service.OrgService;
import com.wehotel.ledger.masterdata.entity.Store;
import com.wehotel.ledger.masterdata.entity.StoreExtMapping;
import com.wehotel.ledger.masterdata.entity.StoreTag;
import com.wehotel.ledger.masterdata.repository.StoreExtMappingRepository;
import com.wehotel.ledger.masterdata.repository.StoreRepository;
import com.wehotel.ledger.masterdata.repository.StoreTagRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 门店档案应用服务（契约 4.x）。建档 / 查重 / 详情 / 非关键字段直改 / 划转，
 * 业务行更新 + 审计快照 + outbox 同事务提交（架构 §5.3）。
 */
@Service
public class StoreService {

    public static final Set<String> BUSINESS_MODES = Set.of("DIRECT", "FRANCHISE", "MANAGED");

    /** ★ 关键字段（建档后修改须走审批，契约 4.3/4.5）。 */
    static final Set<String> KEY_FIELDS = Set.of(
            "name", "brand_code", "business_mode", "region_org_id", "city_org_id",
            "management_company", "address", "room_count", "owner_name", "owner_phone");

    /** 非关键字段直改白名单（契约 4.5）。 */
    static final Set<String> PATCHABLE_FIELDS = Set.of(
            "business_area", "building_area", "meeting_room_count", "parking_count",
            "longitude", "latitude", "star_level", "customer_segment", "manager_name",
            "manager_phone", "license_no", "credit_code", "opening_date", "listing_date");

    private static final String ENDPOINT_CREATE = "POST /v1/stores";

    public record StoreCreateRequest(
            String name, String brandCode, String businessMode, String regionOrgId, String cityOrgId,
            String managementCompany, String province, String city, String district, String address,
            BigDecimal longitude, BigDecimal latitude, String businessArea, BigDecimal buildingArea,
            Integer roomCount, Integer meetingRoomCount, Integer parkingCount, LocalDate openingDate,
            String starLevel, String customerSegment, LocalDate listingDate, String managerName,
            String managerPhone, String ownerName, String ownerPhone, String ownerIdNo, String bankAccount,
            String licenseNo, String creditCode, Boolean draft, Boolean dupConfirmed, String confirmRemark) {
    }

    private final StoreRepository storeRepository;
    private final StoreExtMappingRepository mappingRepository;
    private final StoreTagRepository tagRepository;
    private final StoreCodeGenerator codeGenerator;
    private final DuplicateDetector duplicateDetector;
    private final IdempotencyService idempotencyService;
    private final OrgService orgService;
    private final SensitiveDataCodec codec;
    private final AuditRecorder auditRecorder;
    private final OutboxWriter outboxWriter;
    private final ObjectMapper objectMapper;

    public StoreService(StoreRepository storeRepository, StoreExtMappingRepository mappingRepository,
                        StoreTagRepository tagRepository, StoreCodeGenerator codeGenerator,
                        DuplicateDetector duplicateDetector, IdempotencyService idempotencyService,
                        OrgService orgService, SensitiveDataCodec codec, AuditRecorder auditRecorder,
                        OutboxWriter outboxWriter, ObjectMapper objectMapper) {
        this.storeRepository = storeRepository;
        this.mappingRepository = mappingRepository;
        this.tagRepository = tagRepository;
        this.codeGenerator = codeGenerator;
        this.duplicateDetector = duplicateDetector;
        this.idempotencyService = idempotencyService;
        this.orgService = orgService;
        this.codec = codec;
        this.auditRecorder = auditRecorder;
        this.outboxWriter = outboxWriter;
        this.objectMapper = objectMapper;
    }

    public DuplicateDetector.Result duplicateCheck(String address, String brandCode, Integer roomCount, String name) {
        if (!StringUtils.hasText(address)) {
            throw invalid("address", "详细地址不能为空");
        }
        if (!StringUtils.hasText(brandCode)) {
            throw invalid("brand_code", "品牌不能为空");
        }
        if (roomCount == null || roomCount <= 0) {
            throw invalid("room_count", "客房数须大于 0");
        }
        return duplicateDetector.detect(address, brandCode, roomCount, name);
    }

    @Transactional
    public Map<String, Object> create(StoreCreateRequest request, String idemKey) {
        UserContext user = CurrentUserHolder.require();
        String cached = idempotencyService.findResult(user.accountId(), idemKey, ENDPOINT_CREATE).orElse(null);
        if (cached != null) {
            return readResult(cached);
        }
        boolean draft = Boolean.TRUE.equals(request.draft());
        Store store = new Store();
        store.setName(require(request.name(), "name", "门店名称不能为空"));
        store.setDraft(draft);
        store.setStatus(Store.STATUS_PREPARING);
        store.setVersion(1);
        store.setDeletedFlag(0);
        store.setCreatedBy(user.accountName());
        store.setCreatedAt(LocalDateTime.now());
        store.setUpdatedAt(LocalDateTime.now());

        if (draft) {
            applyOptionalFields(store, request);
        } else {
            validateForFormalCreate(request);
            OrgNode region = resolveOrg(request.regionOrgId(), OrgNode.LEVEL_REGION, "region_org_id");
            OrgNode city = resolveOrg(request.cityOrgId(), OrgNode.LEVEL_CITY, "city_org_id");
            if (!city.getPath().startsWith(region.getPath() + "/")) {
                throw invalid("city_org_id", "城市节点不属于所选大区");
            }
            applyRequiredFields(store, request, region, city);
            DuplicateDetector.Result dup = duplicateDetector.detect(
                    request.address(), request.brandCode(), request.roomCount(), request.name());
            if (dup.hit() && !Boolean.TRUE.equals(request.dupConfirmed())) {
                throw new BizException(ErrorCode.SIMILAR_STORE_FOUND,
                        ErrorCode.SIMILAR_STORE_FOUND.defaultMessage(),
                        Map.of("similar_stores", dup.similarStores()));
            }
            if (Boolean.TRUE.equals(request.dupConfirmed())) {
                if (!StringUtils.hasText(request.confirmRemark())) {
                    throw invalid("confirm_remark", "核实说明不能为空");
                }
                store.setDupKey(dupKey(request.address(), request.brandCode(), request.roomCount()));
            }
            store.setCode(codeGenerator.nextCode());
        }

        try {
            storeRepository.saveAndFlush(store);
        } catch (DataIntegrityViolationException conflict) {
            throw new BizException(ErrorCode.CONCURRENT_CREATE_CONFLICT);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("code", store.getCode());
        result.put("version", store.getVersion());
        result.put("status", store.getStatus());

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("code", store.getCode());
        detail.put("name", store.getName());
        detail.put("draft", store.isDraft());
        if (Boolean.TRUE.equals(request.dupConfirmed())) {
            detail.put("confirm_remark", request.confirmRemark());
        }
        auditRecorder.record(AuditEntry.of("STORE_CREATE", "STORE",
                store.getCode() == null ? String.valueOf(store.getId()) : store.getCode(),
                store.getCode(), detail));
        if (!store.isDraft()) {
            outboxWriter.write(store.getCode(), store.getVersion(), "STORE_CREATED",
                    Map.of("code", store.getCode(), "name", store.getName(), "status", store.getStatus()));
        }
        idempotencyService.save(user.accountId(), idemKey, ENDPOINT_CREATE, writeResult(result));
        return result;
    }

    public Map<String, Object> detail(String code) {
        Store store = requireStore(code);
        checkScope(store);
        UserContext user = CurrentUserHolder.require();

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("code", store.getCode());
        data.put("name", store.getName());
        data.put("former_names", readFormerNames(store.getFormerNames()));
        data.put("brand_code", store.getBrandCode());
        data.put("business_mode", store.getBusinessMode());
        data.put("region_org_id", idString(store.getRegionOrgId()));
        data.put("city_org_id", idString(store.getCityOrgId()));
        data.put("org_path", store.getOrgPath());
        data.put("management_company", store.getManagementCompany());
        data.put("province", store.getProvince());
        data.put("city", store.getCity());
        data.put("district", store.getDistrict());
        data.put("address", store.getAddress());
        data.put("longitude", store.getLongitude());
        data.put("latitude", store.getLatitude());
        data.put("business_area", store.getBusinessArea());
        data.put("building_area", store.getBuildingArea());
        data.put("room_count", store.getRoomCount());
        data.put("meeting_room_count", store.getMeetingRoomCount());
        data.put("parking_count", store.getParkingCount());
        data.put("opening_date", store.getOpeningDate());
        data.put("listing_date", store.getListingDate());
        data.put("star_level", store.getStarLevel());
        data.put("customer_segment", store.getCustomerSegment());
        data.put("status", store.getStatus());
        data.put("manager_name", store.getManagerName());
        data.put("manager_phone", mask(user, "managerPhone", store.getManagerPhone()));
        data.put("owner_name", store.getOwnerName());
        data.put("owner_phone", mask(user, "ownerPhone", store.getOwnerPhone()));
        data.put("owner_id_no", mask(user, "ownerIdNo", store.getOwnerIdNo()));
        data.put("bank_account", mask(user, "bankAccount", store.getBankAccount()));
        data.put("license_no", store.getLicenseNo());
        data.put("credit_code", store.getCreditCode());
        data.put("compliance_tags", complianceTags(store.getCode()));
        data.put("version", store.getVersion());
        data.put("draft", store.isDraft());
        data.put("license_summary", emptyLicenseSummary());
        data.put("contract_summary", emptyContractSummary());
        data.put("ext_mappings", extMappings(store.getCode()));
        data.put("allowed_status_targets", List.of());
        data.put("created_at", store.getCreatedAt());
        data.put("updated_at", store.getUpdatedAt());
        data.put("created_by", store.getCreatedBy());
        return data;
    }

    @Transactional
    public Map<String, Object> patch(String code, JsonNode body) {
        Store store = requireStore(code);
        checkScope(store);
        if (Store.STATUS_CLOSED.equals(store.getStatus()) || Store.STATUS_TERMINATED.equals(store.getStatus())) {
            throw new BizException(ErrorCode.STORE_CLOSED_READONLY);
        }
        if (body == null || !body.isObject() || body.isEmpty()) {
            throw invalid(null, "至少提交一个可修改字段");
        }
        List<String> keys = new ArrayList<>();
        body.fieldNames().forEachRemaining(keys::add);
        for (String key : keys) {
            if ("code".equals(key)) {
                throw invalid("code", "主编码不可修改");
            }
            if (KEY_FIELDS.contains(key)) {
                throw new BizException(ErrorCode.KEY_FIELD_REQUIRES_APPROVAL);
            }
            if (!PATCHABLE_FIELDS.contains(key)) {
                throw invalid(key, "该字段不支持直接修改");
            }
        }

        List<FieldChange> changes = new ArrayList<>();
        if (body.has("business_area")) {
            changes.add(change("business_area", store.getBusinessArea(),
                    store::setBusinessArea, textOrNull(body.get("business_area"))));
        }
        if (body.has("building_area")) {
            BigDecimal value = decimalOrNull(body.get("building_area"), "building_area");
            requireNonNegative(value, "building_area");
            changes.add(change("building_area", store.getBuildingArea(), store::setBuildingArea, value));
        }
        if (body.has("meeting_room_count")) {
            Integer value = intOrNull(body.get("meeting_room_count"), "meeting_room_count");
            requireNonNegative(value, "meeting_room_count");
            changes.add(change("meeting_room_count", store.getMeetingRoomCount(), store::setMeetingRoomCount, value));
        }
        if (body.has("parking_count")) {
            Integer value = intOrNull(body.get("parking_count"), "parking_count");
            requireNonNegative(value, "parking_count");
            changes.add(change("parking_count", store.getParkingCount(), store::setParkingCount, value));
        }
        if (body.has("longitude")) {
            changes.add(change("longitude", store.getLongitude(), store::setLongitude,
                    decimalOrNull(body.get("longitude"), "longitude")));
        }
        if (body.has("latitude")) {
            changes.add(change("latitude", store.getLatitude(), store::setLatitude,
                    decimalOrNull(body.get("latitude"), "latitude")));
        }
        if (body.has("star_level")) {
            changes.add(change("star_level", store.getStarLevel(), store::setStarLevel,
                    textOrNull(body.get("star_level"))));
        }
        if (body.has("customer_segment")) {
            changes.add(change("customer_segment", store.getCustomerSegment(), store::setCustomerSegment,
                    textOrNull(body.get("customer_segment"))));
        }
        if (body.has("manager_name")) {
            changes.add(change("manager_name", store.getManagerName(), store::setManagerName,
                    textOrNull(body.get("manager_name"))));
        }
        if (body.has("manager_phone")) {
            String phone = textOrNull(body.get("manager_phone"));
            validatePhone(phone, "manager_phone");
            changes.add(new FieldChange("manager_phone", SensitiveFields.MASK, SensitiveFields.MASK));
            store.setManagerPhone(codec.encrypt(phone));
        }
        if (body.has("license_no")) {
            changes.add(change("license_no", store.getLicenseNo(), store::setLicenseNo,
                    textOrNull(body.get("license_no"))));
        }
        if (body.has("credit_code")) {
            String creditCode = textOrNull(body.get("credit_code"));
            validateCreditCode(creditCode);
            changes.add(change("credit_code", store.getCreditCode(), store::setCreditCode, creditCode));
        }
        if (body.has("opening_date")) {
            changes.add(change("opening_date", store.getOpeningDate(), store::setOpeningDate,
                    dateOrNull(body.get("opening_date"), "opening_date")));
        }
        if (body.has("listing_date")) {
            changes.add(change("listing_date", store.getListingDate(), store::setListingDate,
                    dateOrNull(body.get("listing_date"), "listing_date")));
        }

        store.setVersion(store.getVersion() + 1);
        store.setUpdatedAt(LocalDateTime.now());
        storeRepository.saveAndFlush(store);

        auditRecorder.record(AuditEntry.of("STORE_UPDATE", "STORE", code, code,
                Map.of("fields", changes.stream().map(FieldChange::field).toList())));
        auditRecorder.recordFieldChanges("STORE", code, code, null, changes);
        outboxWriter.write(code, store.getVersion(), "STORE_UPDATED",
                Map.of("code", code, "version", store.getVersion(),
                        "fields", changes.stream().map(FieldChange::field).toList()));
        return Map.of("version", store.getVersion());
    }

    @Transactional
    public Map<String, Object> transfer(String storeCode, String toOrgId, String reason) {
        Store store = requireStore(storeCode);
        if (!StringUtils.hasText(toOrgId)) {
            throw invalid("to_org_id", "目标城市节点不能为空");
        }
        if (!StringUtils.hasText(reason)) {
            throw invalid("reason", "划转原因不能为空");
        }
        OrgNode city = resolveOrg(toOrgId, OrgNode.LEVEL_CITY, "to_org_id");
        if (city.getParentId() == null) {
            throw invalid("to_org_id", "目标城市节点缺少所属大区");
        }
        store.setRegionOrgId(city.getParentId());
        store.setCityOrgId(city.getId());
        store.setOrgPath(city.getPath());
        store.setVersion(store.getVersion() + 1);
        store.setUpdatedAt(LocalDateTime.now());
        storeRepository.saveAndFlush(store);

        auditRecorder.record(AuditEntry.of("STORE_TRANSFER", "STORE", storeCode, storeCode,
                Map.of("to_org_id", toOrgId, "org_path", city.getPath(), "reason", reason)));
        outboxWriter.write(storeCode, store.getVersion(), "STORE_TRANSFERRED",
                Map.of("code", storeCode, "org_path", city.getPath(), "version", store.getVersion()));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("store_code", storeCode);
        result.put("org_path", city.getPath());
        result.put("version", store.getVersion());
        return result;
    }

    Store requireStore(String code) {
        return storeRepository.findByCodeAndDeletedFlag(code, 0)
                .orElseThrow(() -> new BizException(ErrorCode.NOT_FOUND));
    }

    void checkScope(Store store) {
        UserContext user = CurrentUserHolder.require();
        if (!user.dataScope().allows(store.getOrgPath())) {
            throw new BizException(ErrorCode.DATA_SCOPE_DENIED);
        }
    }

    // ---- helpers ----

    private void validateForFormalCreate(StoreCreateRequest r) {
        require(r.brandCode(), "brand_code", "品牌不能为空");
        require(r.businessMode(), "business_mode", "经营模式不能为空");
        if (!BUSINESS_MODES.contains(r.businessMode())) {
            throw invalid("business_mode", "经营模式仅允许 DIRECT / FRANCHISE / MANAGED");
        }
        require(r.regionOrgId(), "region_org_id", "大区节点不能为空");
        require(r.cityOrgId(), "city_org_id", "城市节点不能为空");
        require(r.managementCompany(), "management_company", "管理公司不能为空");
        require(r.province(), "province", "省不能为空");
        require(r.city(), "city", "市不能为空");
        require(r.district(), "district", "区县不能为空");
        require(r.address(), "address", "详细地址不能为空");
        require(r.starLevel(), "star_level", "星级不能为空");
        require(r.managerName(), "manager_name", "店长姓名不能为空");
        require(r.ownerName(), "owner_name", "业主名称不能为空");
        require(r.licenseNo(), "license_no", "营业执照号不能为空");
        if (r.roomCount() == null || r.roomCount() <= 0) {
            throw invalid("room_count", "客房数须大于 0");
        }
        validatePhone(r.managerPhone(), "manager_phone");
        validateCreditCode(r.creditCode());
        requireNonNegative(r.buildingArea(), "building_area");
        requireNonNegative(r.meetingRoomCount(), "meeting_room_count");
        requireNonNegative(r.parkingCount(), "parking_count");
    }

    private void applyRequiredFields(Store store, StoreCreateRequest r, OrgNode region, OrgNode city) {
        store.setBrandCode(r.brandCode().trim());
        store.setBusinessMode(r.businessMode());
        store.setRegionOrgId(region.getId());
        store.setCityOrgId(city.getId());
        store.setOrgPath(city.getPath());
        store.setManagementCompany(r.managementCompany().trim());
        store.setProvince(r.province().trim());
        store.setCity(r.city().trim());
        store.setDistrict(r.district().trim());
        store.setAddress(r.address().trim());
        store.setRoomCount(r.roomCount());
        store.setStarLevel(r.starLevel().trim());
        store.setManagerName(r.managerName().trim());
        store.setOwnerName(r.ownerName().trim());
        store.setLicenseNo(r.licenseNo().trim());
        store.setCreditCode(r.creditCode().trim());
        store.setManagerPhone(codec.encrypt(r.managerPhone()));
        applyOptionalFields(store, r);
    }

    private void applyOptionalFields(Store store, StoreCreateRequest r) {
        store.setLongitude(r.longitude());
        store.setLatitude(r.latitude());
        store.setBusinessArea(r.businessArea());
        store.setBuildingArea(r.buildingArea());
        store.setMeetingRoomCount(r.meetingRoomCount());
        store.setParkingCount(r.parkingCount());
        store.setOpeningDate(r.openingDate());
        store.setCustomerSegment(r.customerSegment());
        store.setListingDate(r.listingDate());
        if (StringUtils.hasText(r.ownerPhone())) {
            store.setOwnerPhone(codec.encrypt(r.ownerPhone()));
        }
        if (StringUtils.hasText(r.ownerIdNo())) {
            store.setOwnerIdNo(codec.encrypt(r.ownerIdNo()));
        }
        if (StringUtils.hasText(r.bankAccount())) {
            store.setBankAccount(codec.encrypt(r.bankAccount()));
        }
        if (StringUtils.hasText(r.managementCompany())) {
            store.setManagementCompany(r.managementCompany().trim());
        }
        if (StringUtils.hasText(r.starLevel())) {
            store.setStarLevel(r.starLevel().trim());
        }
        if (StringUtils.hasText(r.managerName())) {
            store.setManagerName(r.managerName().trim());
        }
        if (StringUtils.hasText(r.managerPhone())) {
            store.setManagerPhone(codec.encrypt(r.managerPhone()));
        }
        if (StringUtils.hasText(r.ownerName())) {
            store.setOwnerName(r.ownerName().trim());
        }
        if (StringUtils.hasText(r.licenseNo())) {
            store.setLicenseNo(r.licenseNo().trim());
        }
        if (StringUtils.hasText(r.creditCode())) {
            store.setCreditCode(r.creditCode().trim());
        }
    }

    private OrgNode resolveOrg(String orgId, int expectedLevel, String field) {
        if (!StringUtils.hasText(orgId)) {
            throw invalid(field, "组织节点不能为空");
        }
        long id;
        try {
            id = Long.parseLong(orgId.trim());
        } catch (NumberFormatException e) {
            throw invalid(field, "组织节点 ID 非法");
        }
        OrgNode node = orgService.requireOrg(id);
        if (node.getLevel() != expectedLevel) {
            throw invalid(field, expectedLevel == OrgNode.LEVEL_REGION ? "须为大区节点" : "须为城市节点");
        }
        return node;
    }

    private void validatePhone(String phone, String field) {
        if (phone == null || !phone.matches("\\d{11}")) {
            throw invalid(field, "须为 11 位数字手机号");
        }
    }

    private void validateCreditCode(String creditCode) {
        if (creditCode == null || !creditCode.matches("[0-9A-Z]{18}")) {
            throw invalid("credit_code", "统一社会信用代码须为 18 位大写字母或数字");
        }
    }

    private void requireNonNegative(BigDecimal value, String field) {
        if (value != null && value.signum() < 0) {
            throw invalid(field, "不能为负数");
        }
    }

    private void requireNonNegative(Integer value, String field) {
        if (value != null && value < 0) {
            throw invalid(field, "不能为负数");
        }
    }

    private String require(String value, String field, String message) {
        if (!StringUtils.hasText(value)) {
            throw invalid(field, message);
        }
        return value.trim();
    }

    private String dupKey(String address, String brandCode, Integer roomCount) {
        String normalized = (address == null ? "" : address.replaceAll("\\s", ""))
                + "|" + brandCode + "|" + roomCount;
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(normalized.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private String mask(UserContext user, String field, String encrypted) {
        String plain = codec.decrypt(encrypted);
        return SensitiveFields.mask(user.fieldLevel(field), plain);
    }

    private List<Object> complianceTags(String storeCode) {
        List<StoreTag> tags = tagRepository.findByStoreCodeAndActiveFlagOrderBySinceDesc(storeCode, 1);
        List<Object> result = new ArrayList<>();
        for (StoreTag tag : tags) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("code", tag.getTagCode());
            item.put("label", tag.getTagLabel());
            item.put("since", tag.getSince());
            result.add(item);
        }
        return result;
    }

    private List<Object> extMappings(String storeCode) {
        List<StoreExtMapping> mappings =
                mappingRepository.findByStoreCodeAndActiveFlagOrderByIdAsc(storeCode, 1);
        List<Object> result = new ArrayList<>();
        for (StoreExtMapping mapping : mappings) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", String.valueOf(mapping.getId()));
            item.put("system_code", mapping.getSystemCode());
            item.put("ext_code", mapping.getExtCode());
            result.add(item);
        }
        return result;
    }

    private Map<String, Object> emptyLicenseSummary() {
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("total", 0);
        summary.put("expiring", 0);
        summary.put("expired", 0);
        summary.put("missing_core", List.of());
        return summary;
    }

    private Map<String, Object> emptyContractSummary() {
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("active", 0);
        summary.put("expiring", 0);
        return summary;
    }

    private List<String> readFormerNames(String json) {
        if (!StringUtils.hasText(json)) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new com.fasterxml.jackson.core.type.TypeReference<List<String>>() {
            });
        } catch (JsonProcessingException e) {
            return List.of();
        }
    }

    private String idString(Long id) {
        return id == null ? null : String.valueOf(id);
    }

    private String textOrNull(JsonNode node) {
        return node == null || node.isNull() ? null : node.asText();
    }

    private BigDecimal decimalOrNull(JsonNode node, String field) {
        if (node == null || node.isNull()) {
            return null;
        }
        try {
            return node.decimalValue();
        } catch (ArithmeticException e) {
            throw invalid(field, "数值格式不正确");
        }
    }

    private Integer intOrNull(JsonNode node, String field) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.canConvertToInt()) {
            throw invalid(field, "须为整数");
        }
        return node.asInt();
    }

    private LocalDate dateOrNull(JsonNode node, String field) {
        if (node == null || node.isNull()) {
            return null;
        }
        try {
            return LocalDate.parse(node.asText());
        } catch (Exception e) {
            throw invalid(field, "日期格式须为 yyyy-MM-dd");
        }
    }

    private <T> FieldChange change(String field, T before, java.util.function.Consumer<T> setter, T after) {
        setter.accept(after);
        return new FieldChange(field, before, after);
    }

    private String writeResult(Map<String, Object> result) {
        try {
            return objectMapper.writeValueAsString(result);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("result serialization failed", e);
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> readResult(String json) {
        try {
            return objectMapper.readValue(json, Map.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("idempotent result deserialization failed", e);
        }
    }

    private BizException invalid(String field, String reason) {
        return new BizException(ErrorCode.PARAM_INVALID, "参数校验失败",
                Map.of("field_errors", List.of(new FieldErrorItem(field, reason))));
    }
}
