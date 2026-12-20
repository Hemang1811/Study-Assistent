package com.studyassistant.backend.controller;

import com.studyassistant.backend.dto.QuizQuestion;
import com.studyassistant.backend.model.User;
import com.studyassistant.backend.service.QuizGeneratorService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final QuizGeneratorService quizGeneratorService;

    @PostMapping(value = "/quiz", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> generateQuiz(
            @AuthenticationPrincipal User currentUser,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "numQuestions", defaultValue = "5") int numQuestions) {

        List<QuizQuestion> questions = quizGeneratorService.generateQuizFromPdf(currentUser, file, numQuestions);
        return ResponseEntity.ok(Map.of(
                "fileName", file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf",
                "questions", questions
        ));
    }
}