package com.gamelounge.common;

import java.util.Map;
import org.springframework.boot.webmvc.autoconfigure.error.ErrorViewResolver;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.servlet.ModelAndView;

// 화면 주소로 바로 들어오거나 새로고침해도 React 화면(index.html)을 줘요
@Controller
public class PageController {

    private static final String REACT = "forward:/index.html";

    @GetMapping({"/r/{code}", "/me", "/matches/{id}", "/login", "/signup", "/practice/{game}"})
    public String page() {
        return REACT;
    }

    // 없는 주소면 상태는 404 그대로 두고, 안내는 React 화면이 보여 줘요
    @Configuration
    static class NotFoundPage {

        @Bean
        ErrorViewResolver reactNotFound() {
            return (request, status, model) ->
                    status == HttpStatus.NOT_FOUND ? new ModelAndView(REACT, Map.of(), status) : null;
        }
    }
}
