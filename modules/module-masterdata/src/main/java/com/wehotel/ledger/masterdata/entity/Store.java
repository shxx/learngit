package com.wehotel.ledger.masterdata.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * 门店档案聚合根（契约 4.x / 架构 §5.2）。
 * 敏感列（owner_id_no / bank_account / manager_phone / owner_phone）由服务层 AES-GCM 加密后落库。
 */
@Entity
@Table(name = "store")
@Getter
@Setter
@NoArgsConstructor
public class Store {

    public static final String STATUS_PREPARING = "PREPARING";
    public static final String STATUS_PENDING_OPEN = "PENDING_OPEN";
    public static final String STATUS_OPEN = "OPEN";
    public static final String STATUS_RENOVATING = "RENOVATING";
    public static final String STATUS_SUSPENDED = "SUSPENDED";
    public static final String STATUS_CLOSING = "CLOSING";
    public static final String STATUS_CLOSED = "CLOSED";
    public static final String STATUS_TERMINATED = "TERMINATED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "code", unique = true, length = 32)
    private String code;

    @Column(name = "name", nullable = false, length = 128)
    private String name;

    @Column(name = "former_names", columnDefinition = "text")
    private String formerNames;

    @Column(name = "brand_code", length = 64)
    private String brandCode;

    @Column(name = "business_mode", length = 16)
    private String businessMode;

    @Column(name = "region_org_id")
    private Long regionOrgId;

    @Column(name = "city_org_id")
    private Long cityOrgId;

    @Column(name = "org_path", length = 512)
    private String orgPath;

    @Column(name = "management_company", length = 128)
    private String managementCompany;

    @Column(name = "province", length = 32)
    private String province;

    @Column(name = "city", length = 32)
    private String city;

    @Column(name = "district", length = 32)
    private String district;

    @Column(name = "address", length = 255)
    private String address;

    @Column(name = "longitude", precision = 11, scale = 7)
    private BigDecimal longitude;

    @Column(name = "latitude", precision = 11, scale = 7)
    private BigDecimal latitude;

    @Column(name = "business_area", length = 64)
    private String businessArea;

    @Column(name = "building_area", precision = 12, scale = 2)
    private BigDecimal buildingArea;

    @Column(name = "room_count")
    private Integer roomCount;

    @Column(name = "meeting_room_count")
    private Integer meetingRoomCount;

    @Column(name = "parking_count")
    private Integer parkingCount;

    @Column(name = "opening_date")
    private LocalDate openingDate;

    @Column(name = "star_level", length = 32)
    private String starLevel;

    @Column(name = "customer_segment", length = 64)
    private String customerSegment;

    @Column(name = "listing_date")
    private LocalDate listingDate;

    @Column(name = "manager_name", length = 64)
    private String managerName;

    @Column(name = "manager_phone", length = 512)
    private String managerPhone;

    @Column(name = "owner_name", length = 128)
    private String ownerName;

    @Column(name = "owner_phone", length = 512)
    private String ownerPhone;

    @Column(name = "owner_id_no", length = 512)
    private String ownerIdNo;

    @Column(name = "bank_account", length = 512)
    private String bankAccount;

    @Column(name = "license_no", length = 64)
    private String licenseNo;

    @Column(name = "credit_code", length = 32)
    private String creditCode;

    @Column(name = "status", nullable = false, length = 16)
    private String status = STATUS_PREPARING;

    @Column(name = "version", nullable = false)
    private int version = 1;

    @Column(name = "draft", nullable = false)
    private boolean draft;

    @Column(name = "dup_key", unique = true, length = 128)
    private String dupKey;

    @Column(name = "deleted_flag", nullable = false)
    private int deletedFlag;

    @Column(name = "created_by", length = 64)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
