// Fonte única da versão vigente da Política de Privacidade.
// Usada pela página pública, pelo formulário de cadastro e pela validação no servidor.
// Ao publicar uma alteração relevante na política, incremente a versão aqui.
export const CURRENT_PRIVACY_POLICY_VERSION = "1.0";

export const PRIVACY_POLICY_PATH = "/privacidade";

export const SIGN_UP_CONSENT_ERRORS = {
    PRIVACY_POLICY_NOT_ACCEPTED: {
        code: "PRIVACY_POLICY_NOT_ACCEPTED",
        message: "É necessário ler e aceitar a Política de Privacidade para criar a conta.",
    },
    PRIVACY_POLICY_VERSION_MISMATCH: {
        code: "PRIVACY_POLICY_VERSION_MISMATCH",
        message: "A Política de Privacidade foi atualizada. Recarregue a página e leia a versão vigente.",
    },
    LEGAL_AGE_NOT_DECLARED: {
        code: "LEGAL_AGE_NOT_DECLARED",
        message: "O ChoiceLog é destinado a pessoas com 18 anos ou mais.",
    },
} as const;

export type SignUpConsentError =
    (typeof SIGN_UP_CONSENT_ERRORS)[keyof typeof SIGN_UP_CONSENT_ERRORS];

/**
 * Valida, a partir do corpo bruto da requisição de cadastro, se o usuário
 * aceitou expressamente a versão vigente da Política de Privacidade e declarou
 * ter 18 anos ou mais. Retorna o erro encontrado ou null.
 *
 * Exige o valor booleano `true` (não apenas um valor "truthy"), para que
 * strings como "false" ou "on" não sejam aceitas como manifestação de aceite.
 */
export function getSignUpConsentError(body: unknown): SignUpConsentError | null {
    const data = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;

    if (data.acceptPrivacyPolicy !== true) {
        return SIGN_UP_CONSENT_ERRORS.PRIVACY_POLICY_NOT_ACCEPTED;
    }

    if (data.privacyPolicyVersion !== CURRENT_PRIVACY_POLICY_VERSION) {
        return SIGN_UP_CONSENT_ERRORS.PRIVACY_POLICY_VERSION_MISMATCH;
    }

    if (data.declaresLegalAge !== true) {
        return SIGN_UP_CONSENT_ERRORS.LEGAL_AGE_NOT_DECLARED;
    }

    return null;
}
