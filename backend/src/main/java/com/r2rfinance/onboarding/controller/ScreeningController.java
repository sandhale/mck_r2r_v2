package com.r2rfinance.onboarding.controller;

import com.r2rfinance.onboarding.dto.screening.RiskAssessmentResponse;
import com.r2rfinance.onboarding.dto.screening.ScreeningRunRequest;
import com.r2rfinance.onboarding.security.CurrentUser;
import com.r2rfinance.onboarding.service.ScreeningService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/applications/{applicationId}")
public class ScreeningController {

    private final ScreeningService screening;

    public ScreeningController(ScreeningService screening) {
        this.screening = screening;
    }

    @Operation(summary = "Run sanctions, PEP and adverse-media screening for a passed identity")
    @PostMapping("/screenings")
    public RiskAssessmentResponse run(CurrentUser user, @PathVariable UUID applicationId,
            @Valid @RequestBody ScreeningRunRequest request) {
        return screening.run(user, applicationId, request);
    }
}
