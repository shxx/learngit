package com.wehotel.ledger.common.audit;

public record FieldChange(String field, Object before, Object after) {
}
