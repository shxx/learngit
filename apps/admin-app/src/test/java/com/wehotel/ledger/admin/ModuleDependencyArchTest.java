package com.wehotel.ledger.admin;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

/**
 * 11 模块依赖纪律（架构 §3.1）：common 不依赖业务模块；业务模块之间只允许架构约定的单向依赖；模块间无环。
 */
@AnalyzeClasses(packages = "com.wehotel.ledger", importOptions = ImportOption.DoNotIncludeTests.class)
class ModuleDependencyArchTest {

    @ArchTest
    static final ArchRule common_must_not_depend_on_business_modules =
            noClasses().that().resideInAPackage("com.wehotel.ledger.common..")
                    .should().dependOnClassesThat().resideInAnyPackage(
                            "com.wehotel.ledger.iam..",
                            "com.wehotel.ledger.masterdata..",
                            "com.wehotel.ledger.audit..",
                            "com.wehotel.ledger.distribution..",
                            "com.wehotel.ledger.admin..",
                            "com.wehotel.ledger.openapi..");

    @ArchTest
    static final ArchRule iam_must_not_depend_on_downstream_modules =
            noClasses().that().resideInAPackage("com.wehotel.ledger.iam..")
                    .should().dependOnClassesThat().resideInAnyPackage(
                            "com.wehotel.ledger.masterdata..",
                            "com.wehotel.ledger.audit..",
                            "com.wehotel.ledger.distribution..");

    @ArchTest
    static final ArchRule masterdata_must_not_depend_on_distribution =
            noClasses().that().resideInAPackage("com.wehotel.ledger.masterdata..")
                    .should().dependOnClassesThat().resideInAPackage("com.wehotel.ledger.distribution..");

    @ArchTest
    static final ArchRule audit_must_not_depend_on_business_modules =
            noClasses().that().resideInAPackage("com.wehotel.ledger.audit..")
                    .should().dependOnClassesThat().resideInAnyPackage(
                            "com.wehotel.ledger.iam..",
                            "com.wehotel.ledger.masterdata..",
                            "com.wehotel.ledger.distribution..");

    @ArchTest
    static final ArchRule distribution_must_not_depend_on_admin_modules =
            noClasses().that().resideInAPackage("com.wehotel.ledger.distribution..")
                    .should().dependOnClassesThat().resideInAnyPackage(
                            "com.wehotel.ledger.iam..",
                            "com.wehotel.ledger.masterdata..",
                            "com.wehotel.ledger.audit..");

    @ArchTest
    static final ArchRule entities_must_not_depend_on_web_layer =
            noClasses().that().resideInAPackage("..entity..")
                    .should().dependOnClassesThat().resideInAPackage("..web..");

    @ArchTest
    static final ArchRule module_slices_must_be_free_of_cycles =
            slices().matching("com.wehotel.ledger.(*)..").should().beFreeOfCycles();
}
