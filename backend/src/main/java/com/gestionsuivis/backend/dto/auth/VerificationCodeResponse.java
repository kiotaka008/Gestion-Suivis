package com.gestionsuivis.backend.dto.auth;

public record VerificationCodeResponse(String resetToken) {
    @Override
    public String toString() {
        return "VerificationCodeResponse[resetToken=***]";
    }
}
