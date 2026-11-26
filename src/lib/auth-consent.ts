import type { BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { CURRENT_PRIVACY_POLICY_VERSION, getSignUpConsentError } from "./privacy-policy";

// Configuração do Better Auth para o aceite obrigatório da Política de
// Privacidade e a declaração de idade (18+). Isolada aqui para ser usada em
// src/lib/auth.ts e testada com um banco em memória.

// 1) hooks.before: rejeita a requisição de cadastro antes de qualquer
//    processamento, inclusive chamadas diretas à API que ignorem o formulário.
export const signUpConsentHooks: NonNullable<BetterAuthOptions["hooks"]> = {
    before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;
        const consentError = getSignUpConsentError(ctx.body);
        if (consentError) {
            throw new APIError("BAD_REQUEST", consentError);
        }
    }),
};

// 2) databaseHooks: grava versão e data/hora do aceite na mesma inserção do
//    usuário (atômico). Os valores vêm do servidor, nunca do cliente.
//    Qualquer criação de usuário sem aceite válido (ex.: um futuro login
//    social sem essa etapa) também é bloqueada aqui.
export const signUpConsentDatabaseHooks: NonNullable<BetterAuthOptions["databaseHooks"]> = {
    user: {
        create: {
            before: async (user, context) => {
                const consentError = getSignUpConsentError(context?.body);
                if (consentError) {
                    throw new APIError("BAD_REQUEST", consentError);
                }
                const now = new Date();
                return {
                    data: {
                        ...user,
                        privacyPolicyAcceptedVersion: CURRENT_PRIVACY_POLICY_VERSION,
                        privacyPolicyAcceptedAt: now,
                        ageDeclaredAt: now,
                    },
                };
            },
        },
    },
};

// input: false impede que o cliente defina esses campos diretamente;
// returned: false evita expô-los na sessão.
export const signUpConsentUserFields = {
    privacyPolicyAcceptedVersion: {
        type: "string",
        required: false,
        input: false,
        returned: false,
    },
    privacyPolicyAcceptedAt: {
        type: "date",
        required: false,
        input: false,
        returned: false,
    },
    ageDeclaredAt: {
        type: "date",
        required: false,
        input: false,
        returned: false,
    },
} as const;
