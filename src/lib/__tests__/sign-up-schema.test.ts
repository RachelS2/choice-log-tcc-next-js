import { describe, expect, it } from "vitest";
import { signUpSchema } from "@/zod-schemas/sign-up-schema";

const validForm = {
    email: "pessoa@exemplo.com",
    username: "pessoa_teste",
    password: "Senha@123",
    confirmPassword: "Senha@123",
    acceptPrivacyPolicy: true,
    declaresLegalAge: true,
};

function issuePaths(data: unknown): string[] {
    const result = signUpSchema.safeParse(data);
    return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("signUpSchema — aceite e idade", () => {
    it("aceita formulário completo com as duas caixas marcadas", () => {
        expect(signUpSchema.safeParse(validForm).success).toBe(true);
    });

    it("rejeita quando a Política de Privacidade não foi aceita", () => {
        expect(issuePaths({ ...validForm, acceptPrivacyPolicy: false })).toContain("acceptPrivacyPolicy");
    });

    it("rejeita quando a declaração de idade não foi marcada", () => {
        expect(issuePaths({ ...validForm, declaresLegalAge: false })).toContain("declaresLegalAge");
    });

    it("rejeita quando os campos de aceite estão ausentes", () => {
        const withoutConsent: Partial<typeof validForm> = { ...validForm };
        delete withoutConsent.acceptPrivacyPolicy;
        delete withoutConsent.declaresLegalAge;
        expect(issuePaths(withoutConsent)).toEqual(
            expect.arrayContaining(["acceptPrivacyPolicy", "declaresLegalAge"]),
        );
    });

    it("rejeita valores não booleanos", () => {
        expect(issuePaths({ ...validForm, acceptPrivacyPolicy: "true" })).toContain("acceptPrivacyPolicy");
    });
});
