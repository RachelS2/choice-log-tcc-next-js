import { describe, expect, it } from "vitest";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import {
    signUpConsentDatabaseHooks,
    signUpConsentHooks,
    signUpConsentUserFields,
} from "@/lib/auth-consent";
import { CURRENT_PRIVACY_POLICY_VERSION, SIGN_UP_CONSENT_ERRORS } from "@/lib/privacy-policy";

// Integração com o Better Auth real, usando banco em memória (sem PostgreSQL).
// Garante que a regra vale para chamadas diretas à API, não só para o formulário.
function createTestAuth() {
    const db: Record<string, Record<string, unknown>[]> = {
        user: [],
        session: [],
        account: [],
        verification: [],
    };
    const auth = betterAuth({
        baseURL: "http://localhost:3000",
        secret: "segredo-de-teste-com-mais-de-32-caracteres",
        database: memoryAdapter(db),
        emailAndPassword: { enabled: true },
        hooks: signUpConsentHooks,
        databaseHooks: signUpConsentDatabaseHooks,
        user: { additionalFields: signUpConsentUserFields },
        logger: { disabled: true },
    });
    return { auth, db };
}

const baseBody = {
    name: "Pessoa Teste",
    email: "pessoa@exemplo.com",
    password: "Senha@123",
};

const consent = {
    acceptPrivacyPolicy: true,
    declaresLegalAge: true,
    privacyPolicyVersion: CURRENT_PRIVACY_POLICY_VERSION,
};

async function signUpError(auth: ReturnType<typeof createTestAuth>["auth"], body: Record<string, unknown>) {
    try {
        await auth.api.signUpEmail({ body: body as typeof baseBody });
    } catch (error) {
        return error as { status?: string; body?: { code?: string } };
    }
    return null;
}

describe("cadastro com aceite obrigatório (Better Auth)", () => {
    it("bloqueia cadastro direto pela API sem aceite e não cria usuário", async () => {
        const { auth, db } = createTestAuth();
        const error = await signUpError(auth, baseBody);
        expect(error?.status).toBe("BAD_REQUEST");
        expect(error?.body?.code).toBe(SIGN_UP_CONSENT_ERRORS.PRIVACY_POLICY_NOT_ACCEPTED.code);
        expect(db.user).toHaveLength(0);
    });

    it("bloqueia cadastro sem declaração de idade", async () => {
        const { auth, db } = createTestAuth();
        const error = await signUpError(auth, { ...baseBody, ...consent, declaresLegalAge: false });
        expect(error?.body?.code).toBe(SIGN_UP_CONSENT_ERRORS.LEGAL_AGE_NOT_DECLARED.code);
        expect(db.user).toHaveLength(0);
    });

    it("bloqueia cadastro com versão desatualizada da política", async () => {
        const { auth, db } = createTestAuth();
        const error = await signUpError(auth, { ...baseBody, ...consent, privacyPolicyVersion: "0.1" });
        expect(error?.body?.code).toBe(SIGN_UP_CONSENT_ERRORS.PRIVACY_POLICY_VERSION_MISMATCH.code);
        expect(db.user).toHaveLength(0);
    });

    it("impede que o cliente envie a data do aceite", async () => {
        const { auth, db } = createTestAuth();
        const error = await signUpError(auth, {
            ...baseBody,
            ...consent,
            privacyPolicyAcceptedAt: new Date("2000-01-01").toISOString(),
        });
        expect(error?.status).toBe("BAD_REQUEST");
        expect(db.user).toHaveLength(0);
    });

    it("cria usuário e registra versão, data e hora do aceite gerados no servidor", async () => {
        const { auth, db } = createTestAuth();
        const before = Date.now();
        await auth.api.signUpEmail({ body: { ...baseBody, ...consent } });
        const after = Date.now();

        expect(db.user).toHaveLength(1);
        const user = db.user[0];
        expect(user.privacyPolicyAcceptedVersion).toBe(CURRENT_PRIVACY_POLICY_VERSION);
        for (const field of ["privacyPolicyAcceptedAt", "ageDeclaredAt"]) {
            const value = new Date(user[field] as string | Date).getTime();
            expect(value).toBeGreaterThanOrEqual(before);
            expect(value).toBeLessThanOrEqual(after);
        }
        // Campos de entrada do cliente não são gravados no usuário.
        expect(user).not.toHaveProperty("acceptPrivacyPolicy");
        expect(user).not.toHaveProperty("declaresLegalAge");
    });
});
