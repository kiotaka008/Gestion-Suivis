package com.gestionsuivis.backend.dto;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.nio.charset.StandardCharsets;

/**
 * Nouveau mot de passe d'au plus 72 octets UTF-8 : au-delà, BCrypt refuse de le hacher (erreur 500).
 * Un caractère accentué compte pour 2 octets.
 */
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = OctetsBcrypt.Validateur.class)
public @interface OctetsBcrypt {

    int MAXIMUM = 72;

    String message() default "Le mot de passe est trop long (72 caractères maximum, moins s'il contient des accents).";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validateur implements ConstraintValidator<OctetsBcrypt, String> {
        @Override
        public boolean isValid(String valeur, ConstraintValidatorContext contexte) {
            return valeur == null || valeur.getBytes(StandardCharsets.UTF_8).length <= MAXIMUM;
        }
    }
}
