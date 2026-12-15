package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.exception.BadGatewayException;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Runs an external provider call with a timeout. Failures surface as a generic 502 with no provider detail. */
@Component
public class ProviderCall {

    private static final Logger LOG = LoggerFactory.getLogger(ProviderCall.class);

    private final long timeoutMillis;
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();

    public ProviderCall(@Value("${app.adapters.timeout-millis:3000}") long timeoutMillis) {
        this.timeoutMillis = timeoutMillis;
    }

    public <T> T call(String codePrefix, Supplier<T> call) {
        Future<T> future = executor.submit(call::get);
        try {
            return future.get(timeoutMillis, TimeUnit.MILLISECONDS);
        } catch (TimeoutException e) {
            future.cancel(true);
            LOG.warn("Provider call timed out [{}]", codePrefix);
            throw new BadGatewayException(codePrefix + "_TIMEOUT", "The external check timed out. Please try again.");
        } catch (ExecutionException e) {
            LOG.warn("Provider call failed [{}] [{}]", codePrefix,
                    e.getCause() == null ? "unknown" : e.getCause().getClass().getSimpleName());
            throw new BadGatewayException(codePrefix + "_UNAVAILABLE",
                    "The external check is unavailable. Please try again.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            future.cancel(true);
            throw new BadGatewayException(codePrefix + "_UNAVAILABLE",
                    "The external check is unavailable. Please try again.");
        }
    }
}
