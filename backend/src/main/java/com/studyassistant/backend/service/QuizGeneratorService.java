package com.studyassistant.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.genai.Client;
import com.google.genai.types.Content;
import com.google.genai.types.GenerateContentConfig;
import com.google.genai.types.GenerateContentResponse;
import com.google.genai.types.GenerateContentResponseUsageMetadata;
import com.google.genai.types.Part;
import com.google.genai.types.Schema;
import com.studyassistant.backend.dto.QuizQuestion;
import com.studyassistant.backend.model.User;
import com.studyassistant.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class QuizGeneratorService {

    private final Client geminiClient;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${gemini.model:gemini-3.5-flash-lite}")
    private String modelName;

    public List<QuizQuestion> generateQuizFromPdf(User currentUser, MultipartFile file, int numQuestions) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please upload a non-empty PDF file.");
        }

        String extractedText = extractTextFromPdf(file);
        if (extractedText.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not extract readable text from this PDF.");
        }

        String safeText = extractedText.length() > 25_000
                ? extractedText.substring(0, 25_000)
                : extractedText;

        int questionCount = Math.min(Math.max(numQuestions, 3), 15);

        // 1. Define strict JSON Schema matching QuizQuestion
        Schema questionSchema = Schema.builder()
                .type("OBJECT")
                .properties(Map.of(
                        "question", Schema.builder().type("STRING").build(),
                        "options", Schema.builder()
                                .type("ARRAY")
                                .items(Schema.builder().type("STRING").build())
                                .build(),
                        "correctAnswerIndex", Schema.builder().type("INTEGER").build(),
                        "explanation", Schema.builder().type("STRING").build()
                ))
                .required(List.of("question", "options", "correctAnswerIndex", "explanation"))
                .build();

        Schema quizArraySchema = Schema.builder()
                .type("ARRAY")
                .items(questionSchema)
                .build();

        // 2. Configure Gemini for deterministic JSON output
        GenerateContentConfig config = GenerateContentConfig.builder()
                .systemInstruction(Content.fromParts(Part.fromText(
                        "You are an expert technical educator and interviewer. Generate challenging, " +
                        "conceptual multiple-choice questions strictly grounded in the provided study material. " +
                        "Each question must have exactly 4 distinct options and a clear explanation."
                )))
                .responseMimeType("application/json")
                .responseSchema(quizArraySchema)
                .temperature(0.4f)
                .build();

        String prompt = "Generate " + questionCount + " multiple-choice questions based on the following study notes:\n\n" + safeText;

        // 3. Call Gemini and parse structured JSON
        GenerateContentResponse response = geminiClient.models.generateContent(modelName, prompt, config);

        int tokensUsed = response.usageMetadata()
                .flatMap(GenerateContentResponseUsageMetadata::totalTokenCount)
                .orElse(0);

        currentUser.setTotalTokensConsumed(currentUser.getTotalTokensConsumed() + tokensUsed);
        userRepository.save(currentUser);

        try {
            return objectMapper.readValue(response.text(), new TypeReference<List<QuizQuestion>>() {});
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to parse quiz JSON from AI response.");
        }
    }

    private String extractTextFromPdf(MultipartFile file) {
        try (PDDocument document = Loader.loadPDF(file.getBytes())) {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(document).trim();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or corrupted PDF file.");
        }
    }
}