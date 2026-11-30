package com.gestionsuivis.backend.exception;

/** Fonction momentanément indisponible (HTTP 503) ; le message est destiné à l'utilisateur. */
public class ServiceIndisponibleException extends RuntimeException {

    public ServiceIndisponibleException(String message) {
        super(message);
    }
}
