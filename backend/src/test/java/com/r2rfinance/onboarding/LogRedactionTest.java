package com.r2rfinance.onboarding;

import static org.assertj.core.api.Assertions.assertThat;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.r2rfinance.onboarding.model.AuditLog;
import com.r2rfinance.onboarding.repository.ApplicationEventRepository;
import com.r2rfinance.onboarding.repository.AuditLogRepository;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import com.r2rfinance.onboarding.support.FlowSupport;
import com.r2rfinance.onboarding.support.IntegrationTest;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;

/** Opaque provider and document references must not reach logs, audit rows or event rows. */
@IntegrationTest
class LogRedactionTest {

    @Autowired TestRestTemplate rest;
    @Autowired AuditLogRepository audits;
    @Autowired ApplicationEventRepository events;

    @Test
    void referencesNeverAppearInLogsAuditOrEvents() {
        Logger root = (Logger) LoggerFactory.getLogger(org.slf4j.Logger.ROOT_LOGGER_NAME);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        root.addAppender(appender);
        try {
            FlowSupport amara = new FlowSupport(rest, Persona.APPLICANT_1);
            UUID id = amara.detailsCaptured();
            String digital = "fail-SECRETDIGITAL" + id;
            String docRef = "vault://SECRETDOCREF" + id;
            amara.verify(id, digital);
            amara.post("/applications/" + id + "/identity-documents", Map.of("documentType", "PASSPORT",
                    "expiryDate", LocalDate.now().plusYears(2).toString(), "reference", docRef));
            UUID other = amara.detailsCaptured();
            amara.verify(other, "error-SECRETERR" + other);
            UUID screened = amara.detailsCaptured();
            amara.verify(screened, "ok-" + screened);
            amara.screen(screened, "error-SECRETRUN" + screened);

            for (ILoggingEvent e : appender.list) {
                assertThat(e.getFormattedMessage()).doesNotContain("SECRET");
            }
            for (UUID app : new UUID[] {id, other, screened}) {
                for (AuditLog a : audits.findByApplicationIdOrderByIdAsc(app)) {
                    assertThat(String.valueOf(a.getMetadata())).doesNotContain("SECRET");
                }
                events.findByApplicationIdOrderByIdAsc(app)
                        .forEach(ev -> assertThat(String.valueOf(ev.getMetadata())).doesNotContain("SECRET"));
            }
        } finally {
            root.detachAppender(appender);
        }
    }
}
