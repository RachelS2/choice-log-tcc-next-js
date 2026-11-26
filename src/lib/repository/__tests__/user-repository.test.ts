import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, authMock, headersMock } = vi.hoisted(() => ({
  prismaMock: {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
  authMock: {
    api: {
      getSession: vi.fn(),
      changePassword: vi.fn(),
      resetPassword: vi.fn(),
    },
  },
  headersMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("@/lib/auth", () => ({ auth: authMock }));
vi.mock("next/headers", () => ({ headers: headersMock }));

import {
  deleteUserAccount,
  fetchUserProfile,
  resetPassword,
  updatePassword,
  updateUserProfile,
} from "@/lib/repository/user-repository";
import type { UpdateUserProfileDTO } from "@/models/user";
import type { ChangePasswordSchemaType, ResetPasswordSchemaType } from "@/zod-schemas/user-settings";

const REQUEST_HEADERS = new Headers({ cookie: "session=abc" });
const SESSION = { user: { id: "user-1" } };
const CREATED_AT = new Date(2026, 0, 1);
const UPDATED_AT = new Date(2026, 0, 2);

beforeEach(() => {
  headersMock.mockResolvedValue(REQUEST_HEADERS);
  authMock.api.getSession.mockResolvedValue(SESSION);
});

function withoutSession() {
  authMock.api.getSession.mockResolvedValue(null);
}

describe("fetchUserProfile", () => {
  it("usa os headers da requisição para obter a sessão", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await fetchUserProfile();
    expect(authMock.api.getSession).toHaveBeenCalledWith({ headers: REQUEST_HEADERS });
  });

  it("retorna null e não consulta o banco quando não há sessão", async () => {
    withoutSession();
    await expect(fetchUserProfile()).resolves.toBeNull();
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  it("retorna null quando o usuário não existe no banco", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(fetchUserProfile()).resolves.toBeNull();
    expect(prismaMock.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "user-1" } })
    );
  });

  it("monta o perfil completo do usuário", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      name: "Rachel",
      image: "https://img/r.png",
      email: "rachel@email.com",
      emailVerified: true,
      incomeRange: "UP_TO_1_MINIMUM_WAGE",
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
    });

    await expect(fetchUserProfile()).resolves.toEqual({
      id: "user-1",
      name: "Rachel",
      image: "https://img/r.png",
      email: "rachel@email.com",
      emailVerified: true,
      incomeRange: "UP_TO_1_MINIMUM_WAGE",
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
    });
  });

  it("aplica valores padrão para campos nulos", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      name: null,
      image: null,
      email: null,
      emailVerified: null,
      incomeRange: "PREFER_NOT_TO_SAY",
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
    });

    const profile = await fetchUserProfile();
    expect(profile).toMatchObject({ name: "", image: null, email: "", emailVerified: false });
  });
});

describe("updateUserProfile", () => {
  const profile = {
    name: "Rachel Silva",
    image: null,
    incomeRange: "PREFER_NOT_TO_SAY",
  } as UpdateUserProfileDTO;

  it("retorna Unauthorized sem sessão", async () => {
    withoutSession();
    await expect(updateUserProfile(profile)).resolves.toEqual({
      success: false,
      message: "Unauthorized",
    });
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("atualiza o usuário da sessão e retorna sucesso", async () => {
    prismaMock.user.update.mockResolvedValue({});

    await expect(updateUserProfile(profile)).resolves.toEqual({
      success: true,
      message: "Perfil atualizado com sucesso.",
    });
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: {
        name: "Rachel Silva",
        image: null,
        incomeRange: "PREFER_NOT_TO_SAY",
        updatedAt: expect.any(Date),
      },
    });
  });

  it("retorna falha quando o banco lança erro", async () => {
    prismaMock.user.update.mockRejectedValue(new Error("db"));
    await expect(updateUserProfile(profile)).resolves.toEqual({
      success: false,
      message: "Não foi possível atualizar o perfil.",
    });
  });
});

describe("deleteUserAccount", () => {
  it("retorna Unauthorized sem sessão", async () => {
    withoutSession();
    await expect(deleteUserAccount()).resolves.toEqual({ success: false, message: "Unauthorized" });
    expect(prismaMock.user.delete).not.toHaveBeenCalled();
  });

  it("exclui o usuário da sessão", async () => {
    prismaMock.user.delete.mockResolvedValue({});
    await expect(deleteUserAccount()).resolves.toEqual({
      success: true,
      message: "Conta excluída com sucesso.",
    });
    expect(prismaMock.user.delete).toHaveBeenCalledWith({ where: { id: "user-1" } });
  });

  it("retorna falha quando o banco lança erro", async () => {
    prismaMock.user.delete.mockRejectedValue(new Error("db"));
    await expect(deleteUserAccount()).resolves.toEqual({
      success: false,
      message: "Não foi possível excluir a conta.",
    });
  });
});

describe("updatePassword", () => {
  const data = {
    password: "SenhaAtual@1",
    newPassword: "SenhaNova@2",
    confirmPassword: "SenhaNova@2",
  } as ChangePasswordSchemaType;

  it("retorna 'Não autorizado' sem sessão", async () => {
    withoutSession();
    await expect(updatePassword(data)).resolves.toEqual({ success: false, message: "Não autorizado" });
    expect(authMock.api.changePassword).not.toHaveBeenCalled();
  });

  it("troca a senha revogando outras sessões", async () => {
    authMock.api.changePassword.mockResolvedValue({});

    await expect(updatePassword(data)).resolves.toEqual({
      success: true,
      message: "Senha atualizada com sucesso.",
    });
    expect(authMock.api.changePassword).toHaveBeenCalledWith({
      body: {
        currentPassword: "SenhaAtual@1",
        newPassword: "SenhaNova@2",
        revokeOtherSessions: true,
      },
      headers: REQUEST_HEADERS,
    });
  });

  it("retorna 'Senha atual incorreta.' quando a troca falha", async () => {
    authMock.api.changePassword.mockRejectedValue(new Error("INVALID_PASSWORD"));
    await expect(updatePassword(data)).resolves.toEqual({
      success: false,
      message: "Senha atual incorreta.",
    });
  });
});

describe("resetPassword", () => {
  const data = { newPassword: "SenhaNova@2", confirmPassword: "SenhaNova@2" } as ResetPasswordSchemaType;

  it("redefine a senha com o token informado (sem exigir sessão)", async () => {
    withoutSession();
    authMock.api.resetPassword.mockResolvedValue({});

    await expect(resetPassword(data, "token-123")).resolves.toEqual({
      success: true,
      message: "Senha redefinida com sucesso.",
    });
    expect(authMock.api.resetPassword).toHaveBeenCalledWith({
      body: { token: "token-123", newPassword: "SenhaNova@2" },
    });
  });

  it("devolve a mensagem do erro quando é uma instância de Error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    authMock.api.resetPassword.mockRejectedValue(new Error("Token expirado"));

    await expect(resetPassword(data, "token")).resolves.toEqual({
      success: false,
      message: "Token expirado",
    });
  });

  it("devolve mensagem padrão para erros desconhecidos", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    authMock.api.resetPassword.mockRejectedValue("falha");

    await expect(resetPassword(data, "token")).resolves.toEqual({
      success: false,
      message: "Não foi possível redefinir sua senha.",
    });
  });
});
