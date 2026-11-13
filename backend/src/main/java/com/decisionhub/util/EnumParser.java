package com.decisionhub.util;

import com.decisionhub.exception.BadRequestException;

import java.util.Arrays;
import java.util.stream.Collectors;

/** Turns text such as "career" into the enum value CAREER, or throws a friendly 400 error. */
public final class EnumParser {

    private EnumParser() {
    }

    public static <E extends Enum<E>> E parse(Class<E> type, String value, String fieldName) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException(fieldName + " is required");
        }
        String wanted = value.trim().toUpperCase().replace(' ', '_');
        for (E constant : type.getEnumConstants()) {
            if (constant.name().equals(wanted)) {
                return constant;
            }
        }
        String allowed = Arrays.stream(type.getEnumConstants()).map(Enum::name).collect(Collectors.joining(", "));
        throw new BadRequestException("Invalid " + fieldName + ". Allowed values: " + allowed);
    }
}
