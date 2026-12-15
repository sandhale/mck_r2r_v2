package com.r2rfinance.onboarding.dto.application;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record AddressInput(
        @NotBlank @Size(max = 200) String line1,
        @Size(max = 200) String line2,
        @NotBlank @Size(max = 100) String city,
        @NotBlank @Size(max = 20) String postcode,
        @NotBlank @Pattern(regexp = "[A-Za-z]{2}", message = "must be a 2-letter country code") String countryCode,
        @NotNull @PastOrPresent LocalDate fromDate,
        LocalDate toDate) {

    @JsonIgnore
    @AssertTrue(message = "toDate must not be before fromDate")
    public boolean isToDateNotBeforeFromDate() {
        return toDate == null || fromDate == null || !toDate.isBefore(fromDate);
    }
}
