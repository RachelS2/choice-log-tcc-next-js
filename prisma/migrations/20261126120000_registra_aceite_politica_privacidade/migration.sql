-- Registro do aceite da Política de Privacidade e da declaração de idade (18+).
-- Colunas anuláveis: contas criadas antes desta migration não possuem aceite registrado.
-- AlterTable
ALTER TABLE "user" ADD COLUMN     "ageDeclaredAt" TIMESTAMP(3),
ADD COLUMN     "privacyPolicyAcceptedAt" TIMESTAMP(3),
ADD COLUMN     "privacyPolicyAcceptedVersion" VARCHAR(20);
