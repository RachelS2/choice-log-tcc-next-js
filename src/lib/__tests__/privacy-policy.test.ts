import { describe, expect, it } from "vitest";
import {
    CURRENT_PRIVACY_POLICY_VERSION,
    getSignUpConsentError,
    SIGN_UP_CONSENT_ERRORS,
} from "@/lib/privacy-policy";

const validBody = {
    acceptPrivacyPolicy: true,
    declaresLegalAge: true,
    privacyPolicyVersion: CURRENT_PRIVACY_POLICY_VERSION,
};

describe("getSignUpConsentError", () => {
    it("aceita corpo com aceite, versão vigente e declaração de idade", () => {
        expect(getSignUpConsentError(validBody)).toBeNull();
    });

    it.each([undefined, null, "texto", 42])("rejeita corpo inválido (%s)", (body) => {
        expect(getSignUpConsentError(body)).toEqual(SIGN_UP_CONSENT_ERRORS.PRIVACY_POLICY_NOT_ACCEPTED);
    });

    it.each([undefined, false, "true", "on", 1])(
        "rejeita acceptPrivacyPolicy diferente do booleano true (%s)",
        (acceptPrivacyPolicy) => {
            expect(getSignUpConsentError({ ...validBody, acceptPrivacyPolicy }))
                .toEqual(SIGN_UP_CONSENT_ERRORS.PRIVACY_POLICY_NOT_ACCEPTED);
        },
    );

    it.each([undefined, "0.9", "2.0", 1])("rejeita versão diferente da vigente (%s)", (privacyPolicyVersion) => {
        expect(getSignUpConsentError({ ...validBody, privacyPolicyVersion }))
            .toEqual(SIGN_UP_CONSENT_ERRORS.PRIVACY_POLICY_VERSION_MISMATCH);
    });

    it.each([undefined, false, "true", 1])(
        "rejeita declaresLegalAge diferente do booleano true (%s)",
        (declaresLegalAge) => {
            expect(getSignUpConsentError({ ...validBody, declaresLegalAge }))
                .toEqual(SIGN_UP_CONSENT_ERRORS.LEGAL_AGE_NOT_DECLARED);
        },
    );
});
