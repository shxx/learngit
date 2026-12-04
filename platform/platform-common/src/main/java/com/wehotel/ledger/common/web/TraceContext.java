package com.wehotel.ledger.common.web;

import org.slf4j.MDC;

public final class TraceContext {

    public static final String MDC_KEY = "trace_id";
    private static final ThreadLocal<String> CURRENT = new ThreadLocal<>();

    private TraceContext() {
    }

    public static void set(String traceId) {
        CURRENT.set(traceId);
        MDC.put(MDC_KEY, traceId);
    }

    public static String currentTraceId() {
        String traceId = CURRENT.get();
        return traceId == null ? "" : traceId;
    }

    public static void clear() {
        CURRENT.remove();
        MDC.remove(MDC_KEY);
    }
}
