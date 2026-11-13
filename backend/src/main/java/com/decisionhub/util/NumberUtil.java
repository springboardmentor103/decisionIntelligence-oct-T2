package com.decisionhub.util;

public final class NumberUtil {

    private NumberUtil() {
    }

    /** Rounds to one decimal place, e.g. 66.666 becomes 66.7. */
    public static double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    public static String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
