package com.wehotel.ledger.openapi;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

/**
 * 开放网关隔离（架构 §3.1）：open-api 仅依赖 common + distribution，不得引入管理端业务模块。
 */
@AnalyzeClasses(packages = "com.wehotel.ledger", importOptions = ImportOption.DoNotIncludeTests.class)
class OpenApiArchitectureTest {

    @ArchTest
    static final ArchRule open_api_must_not_depend_on_admin_modules =
            noClasses().that().resideInAPackage("com.wehotel.ledger.openapi..")
                    .should().dependOnClassesThat().resideInAnyPackage(
                            "com.wehotel.ledger.iam..",
                            "com.wehotel.ledger.masterdata..",
                            "com.wehotel.ledger.audit..",
                            "com.wehotel.ledger.admin..");

    @ArchTest
    static final ArchRule distribution_must_not_depend_on_admin_modules =
            noClasses().that().resideInAPackage("com.wehotel.ledger.distribution..")
                    .should().dependOnClassesThat().resideInAnyPackage(
                            "com.wehotel.ledger.iam..",
                            "com.wehotel.ledger.masterdata..",
                            "com.wehotel.ledger.audit..",
                            "com.wehotel.ledger.admin..");

    @ArchTest
    static final ArchRule gateway_slices_must_be_free_of_cycles =
            slices().matching("com.wehotel.ledger.(*)..").should().beFreeOfCycles();
}
