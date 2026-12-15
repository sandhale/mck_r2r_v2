package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

@Entity
@Table(name = "policy_keys")
public class PolicyKey {

    @Id
    @Column(name = "policy_key", length = 100)
    private String key;

    @Column(name = "policy_value", nullable = false, length = 1000)
    private String value;

    protected PolicyKey() {
    }

    public PolicyKey(String key, String value) {
        this.key = key;
        this.value = value;
    }

    public String getKey() { return key; }
    public String getValue() { return value; }

    public void changeValue(String newValue) {
        this.value = newValue;
    }

    @Override
    public boolean equals(Object o) {
        return this == o || (o instanceof PolicyKey p && Objects.equals(key, p.key));
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(key);
    }
}
