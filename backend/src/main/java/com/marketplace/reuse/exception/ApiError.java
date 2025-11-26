package com.marketplace.reuse.exception;

import java.time.Instant;

public record ApiError(
        Instant timestamp,
        int status,
        String error,
        String path,
        String message
) {
    public static ApiError of(int status, String error, String path, String message) {
        return new ApiError(Instant.now(), status, error, path, message);
    }
}

