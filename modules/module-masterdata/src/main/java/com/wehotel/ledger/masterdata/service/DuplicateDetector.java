package com.wehotel.ledger.masterdata.service;

import com.wehotel.ledger.masterdata.entity.Store;
import com.wehotel.ledger.masterdata.repository.StoreRepository;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * 门店查重：地址 + 品牌 + 客房数加权相似度（契约 4.2，权重/阈值为内部经验值，见【风险 & 待确认】）。
 */
@Component
public class DuplicateDetector {

    static final double THRESHOLD = 0.85;
    private static final double W_ADDRESS = 0.6;
    private static final double W_BRAND = 0.25;
    private static final double W_ROOM = 0.15;
    private static final int MAX_CANDIDATES = 10;

    public record Candidate(String code, String name, String address, String brandCode,
                            int roomCount, double similarity) {
    }

    public record Result(boolean hit, List<Candidate> similarStores) {
    }

    private final StoreRepository storeRepository;

    public DuplicateDetector(StoreRepository storeRepository) {
        this.storeRepository = storeRepository;
    }

    public Result detect(String address, String brandCode, Integer roomCount, String name) {
        List<Store> candidates = storeRepository.findByBrandCodeAndDeletedFlagAndDraftFalse(brandCode, 0);
        List<Candidate> matches = new ArrayList<>();
        for (Store existing : candidates) {
            double score = similarity(address, brandCode, roomCount, existing);
            if (score >= THRESHOLD) {
                int rooms = existing.getRoomCount() == null ? 0 : existing.getRoomCount();
                matches.add(new Candidate(existing.getCode(), existing.getName(), existing.getAddress(),
                        existing.getBrandCode(), rooms, round(score)));
            }
        }
        matches.sort(Comparator.comparingDouble(Candidate::similarity).reversed());
        if (matches.size() > MAX_CANDIDATES) {
            matches = matches.subList(0, MAX_CANDIDATES);
        }
        return new Result(!matches.isEmpty(), matches);
    }

    double similarity(String address, String brandCode, Integer roomCount, Store existing) {
        double addressScore = jaccard(bigrams(address), bigrams(existing.getAddress()));
        double brandScore = brandCode != null && brandCode.equals(existing.getBrandCode()) ? 1.0 : 0.0;
        double roomScore = roomScore(roomCount, existing.getRoomCount());
        return W_ADDRESS * addressScore + W_BRAND * brandScore + W_ROOM * roomScore;
    }

    private double roomScore(Integer left, Integer right) {
        if (left == null || left <= 0 || right == null || right <= 0) {
            return 0.0;
        }
        int max = Math.max(left, right);
        if (max <= 0) {
            return 0.0;
        }
        return 1.0 - Math.min(Math.abs(left - right) / (double) max, 1.0);
    }

    private Set<String> bigrams(String raw) {
        Set<String> grams = new HashSet<>();
        if (!StringUtils.hasText(raw)) {
            return grams;
        }
        String normalized = raw.toLowerCase().replaceAll("[\\s,，.。、\\-—_/()（）]", "");
        if (normalized.length() == 1) {
            grams.add(normalized);
            return grams;
        }
        for (int i = 0; i + 1 < normalized.length(); i++) {
            grams.add(normalized.substring(i, i + 2));
        }
        return grams;
    }

    private double jaccard(Set<String> left, Set<String> right) {
        if (left.isEmpty() || right.isEmpty()) {
            return 0.0;
        }
        Set<String> intersection = new HashSet<>(left);
        intersection.retainAll(right);
        Set<String> union = new HashSet<>(left);
        union.addAll(right);
        return intersection.size() / (double) union.size();
    }

    private double round(double value) {
        return Math.round(value * 10000.0) / 10000.0;
    }
}
