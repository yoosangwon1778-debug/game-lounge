package com.gamelounge.common;

import java.util.HashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

// 오류는 { "칸 이름": "문구" } 모양으로 답해요. 칸과 상관없는 오류의 이름은 message예요
@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleInvalid(MethodArgumentNotValidException e) {
        Map<String, String> errors = new HashMap<>();
        for (FieldError error : e.getBindingResult().getFieldErrors()) {
            errors.put(error.getField(), error.getDefaultMessage());
        }
        return errors;
    }

    @ExceptionHandler(FieldErrorException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleFieldError(FieldErrorException e) {
        return Map.of(e.getField(), e.getMessage());
    }

    @ExceptionHandler(PlayException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public Map<String, String> handlePlay(PlayException e) {
        return Map.of("message", e.getMessage());
    }
}
