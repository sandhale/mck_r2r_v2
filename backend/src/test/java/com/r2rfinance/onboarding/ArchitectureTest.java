package com.r2rfinance.onboarding;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.fields;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.methods;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.domain.JavaAnnotation;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.domain.JavaMethod;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;
import com.tngtech.archunit.library.Architectures;
import java.util.Set;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class ArchitectureTest {

    private static final String BASE = "com.r2rfinance.onboarding";
    private static final Set<String> ALLOWED_PROPAGATION = Set.of("REQUIRED", "SUPPORTS", "MANDATORY");
    private static JavaClasses main;

    @BeforeAll
    static void importMain() {
        main = new ClassFileImporter().withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS).importPackages(BASE);
    }

    @Test
    void layersPointOneWay() {
        Architectures.layeredArchitecture().consideringOnlyDependenciesInLayers().withOptionalLayers(true)
                .layer("Controller").definedBy("..controller..")
                .layer("Service").definedBy("..service..")
                .layer("Repository").definedBy("..repository..")
                .layer("Model").definedBy("..model..")
                .whereLayer("Controller").mayNotBeAccessedByAnyLayer()
                .whereLayer("Service").mayOnlyBeAccessedByLayers("Controller")
                .whereLayer("Repository").mayOnlyBeAccessedByLayers("Service")
                .check(main);
    }

    @Test
    void controllersDoNotTouchEntitiesOrRepositories() {
        noClasses().that().resideInAPackage("..controller..")
                .should().dependOnClassesThat().resideInAnyPackage("..model..", "..repository..")
                .check(main);
    }

    @Test
    void dtosDoNotReferenceEntities() {
        noClasses().that().resideInAPackage("..dto..").should().dependOnClassesThat().resideInAPackage("..model..")
                .check(main);
    }

    @Test
    void servicesDoNotUseHttpTypes() {
        noClasses().that().resideInAPackage("..service..")
                .should().dependOnClassesThat().resideInAnyPackage("jakarta.servlet..", "org.springframework.web..",
                        "org.springframework.http..")
                .check(main);
    }

    @Test
    void noFieldInjection() {
        fields().should().notBeAnnotatedWith(org.springframework.beans.factory.annotation.Autowired.class)
                .check(main);
    }

    @Test
    void transactionalNeverStartsASecondTransaction() {
        ArchCondition<JavaMethod> condition = new ArchCondition<>("use only REQUIRED/SUPPORTS/MANDATORY propagation") {
            @Override
            public void check(JavaMethod method, ConditionEvents events) {
                check(method.tryGetAnnotationOfType(org.springframework.transaction.annotation.Transactional.class)
                        .isPresent() ? method.getAnnotationOfType(
                                org.springframework.transaction.annotation.Transactional.class) : null, method, events);
                method.getOwner().tryGetAnnotationOfType(
                        org.springframework.transaction.annotation.Transactional.class)
                        .ifPresent(t -> check(t, method, events));
            }

            private void check(org.springframework.transaction.annotation.Transactional t, JavaMethod m,
                               ConditionEvents events) {
                if (t != null && !ALLOWED_PROPAGATION.contains(t.propagation().name())) {
                    events.add(SimpleConditionEvent.violated(m, m.getFullName() + " uses " + t.propagation()));
                }
            }
        };
        methods().should(condition).check(main);
    }

    @Test
    void entitiesStayInModelPackage() {
        classes().that().areAnnotatedWith(jakarta.persistence.Entity.class).should().resideInAPackage("..model..")
                .check(main);
    }

    @SuppressWarnings("unused")
    private static boolean unused(JavaAnnotation<?> a) {
        return a != null;
    }
}
