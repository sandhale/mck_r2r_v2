package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;

/** Personal data: one entry of the address history. */
@Entity
@Table(name = "addresses")
public class Address {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Column(nullable = false, length = 200)
    private String line1;

    @Column(length = 200)
    private String line2;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(nullable = false, length = 20)
    private String postcode;

    @Column(name = "country_code", nullable = false, length = 2)
    private String countryCode;

    @Column(name = "from_date", nullable = false)
    private Instant fromDate;

    @Column(name = "to_date")
    private Instant toDate;

    @Column(name = "retention_days", nullable = false)
    private int retentionDays;

    protected Address() {
    }

    public Address(UUID id, UUID applicationId, String line1, String line2, String city, String postcode,
                   String countryCode, LocalDate fromDate, LocalDate toDate, int retentionDays) {
        this.id = id;
        this.applicationId = applicationId;
        this.line1 = line1;
        this.line2 = line2;
        this.city = city;
        this.postcode = postcode;
        this.countryCode = countryCode;
        this.fromDate = fromDate.atStartOfDay().toInstant(ZoneOffset.UTC);
        this.toDate = toDate == null ? null : toDate.atStartOfDay().toInstant(ZoneOffset.UTC);
        this.retentionDays = retentionDays;
    }

    /** Right to erasure: blanks the address text, keeps the dates and country as evidence. */
    public void anonymize() {
        this.line1 = "ERASED";
        this.line2 = null;
        this.city = "ERASED";
        this.postcode = "ERASED";
    }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public String getLine1() { return line1; }
    public String getLine2() { return line2; }
    public String getCity() { return city; }
    public String getPostcode() { return postcode; }
    public String getCountryCode() { return countryCode; }
    public LocalDate getFromDate() { return fromDate.atZone(ZoneOffset.UTC).toLocalDate(); }
    public LocalDate getToDate() { return toDate == null ? null : toDate.atZone(ZoneOffset.UTC).toLocalDate(); }
    public int getRetentionDays() { return retentionDays; }
}
