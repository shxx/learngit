package com.wehotel.ledger.masterdata.service;

import com.wehotel.ledger.masterdata.entity.Store;
import com.wehotel.ledger.masterdata.repository.StoreRepository;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DuplicateDetectorTest {

    private static final String ADDRESS = "上海市黄浦区南京东路100号";

    @Test
    void identicalStoreScoresFullSimilarity() {
        DuplicateDetector detector = new DuplicateDetector(null);

        double score = detector.similarity(ADDRESS, "HZ", 120, store("MD10000001", ADDRESS, "HZ", 120));

        assertThat(score).isEqualTo(1.0);
    }

    @Test
    void differentAddressFallsBelowThreshold() {
        DuplicateDetector detector = new DuplicateDetector(null);

        double score = detector.similarity(ADDRESS, "HZ", 120,
                store("MD10000001", "北京市朝阳区建国路88号", "HZ", 120));

        assertThat(score).isLessThan(DuplicateDetector.THRESHOLD);
    }

    @Test
    void detectsAndSortsCandidatesAboveThreshold() {
        StoreRepository repository = mock(StoreRepository.class);
        Store exact = store("MD10000002", ADDRESS, "HZ", 120);
        Store farAway = store("MD10000003", "北京市朝阳区建国路88号", "HZ", 200);
        when(repository.findByBrandCodeAndDeletedFlagAndDraftFalse("HZ", 0))
                .thenReturn(List.of(farAway, exact));
        DuplicateDetector detector = new DuplicateDetector(repository);

        DuplicateDetector.Result result = detector.detect(ADDRESS, "HZ", 120, "测试门店");

        assertThat(result.hit()).isTrue();
        assertThat(result.similarStores()).hasSize(1);
        assertThat(result.similarStores().get(0).code()).isEqualTo("MD10000002");
        assertThat(result.similarStores().get(0).similarity()).isEqualTo(1.0);
    }

    @Test
    void reportsNoHitWhenNothingMatches() {
        StoreRepository repository = mock(StoreRepository.class);
        when(repository.findByBrandCodeAndDeletedFlagAndDraftFalse("HT", 0)).thenReturn(List.of());
        DuplicateDetector detector = new DuplicateDetector(repository);

        DuplicateDetector.Result result = detector.detect(ADDRESS, "HT", 120, "新门店");

        assertThat(result.hit()).isFalse();
        assertThat(result.similarStores()).isEmpty();
    }

    @Test
    void roomScoreIsZeroWhenCountsMissing() {
        DuplicateDetector detector = new DuplicateDetector(null);
        Store existing = store("MD10000004", ADDRESS, "HZ", 0);

        double score = detector.similarity(ADDRESS, "HZ", 120, existing);

        assertThat(score).isGreaterThanOrEqualTo(DuplicateDetector.THRESHOLD).isLessThan(0.9);
    }

    private Store store(String code, String address, String brandCode, int roomCount) {
        Store store = new Store();
        store.setCode(code);
        store.setName("测试门店");
        store.setAddress(address);
        store.setBrandCode(brandCode);
        store.setRoomCount(roomCount);
        return store;
    }
}
