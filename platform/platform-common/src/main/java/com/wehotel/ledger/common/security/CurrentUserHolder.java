package com.wehotel.ledger.common.security;

import com.wehotel.ledger.common.error.BizException;
import com.wehotel.ledger.common.error.ErrorCode;

public final class CurrentUserHolder {

    private static final ThreadLocal<UserContext> CURRENT = new ThreadLocal<>();

    private CurrentUserHolder() {
    }

    public static void set(UserContext context) {
        CURRENT.set(context);
    }

    public static UserContext require() {
        UserContext context = CURRENT.get();
        if (context == null) {
            throw new BizException(ErrorCode.UNAUTHENTICATED);
        }
        return context;
    }

    public static UserContext currentOrNull() {
        return CURRENT.get();
    }

    public static void clear() {
        CURRENT.remove();
    }
}
