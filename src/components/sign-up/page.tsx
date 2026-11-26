'use client';
import { Mail, User, Lock, Loader2, ArrowRightIcon, MailCheck, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Control, Controller, FieldError, useForm, UseFormRegister } from "react-hook-form";
import { Checkbox } from "../ui/checkbox";
import {
    CURRENT_PRIVACY_POLICY_VERSION,
    PRIVACY_POLICY_PATH,
    SIGN_UP_CONSENT_ERRORS,
} from "@/lib/privacy-policy";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { AuthFormStateModel } from "@/models/auth/auth-form-state-model";
import PasswordInput from "../sign-in/password-input";
import Link from "next/link";
import { signUpSchema, SignUpSchemaType } from "@/zod-schemas/sign-up-schema";
import VerifyEmailPage from "./verify-email/page";

type HtmlFor = "username" | "email" | "password" | "confirmPassword";


function createLabelsAndInputs(
    htmlFor: HtmlFor,
    placeholder: string,
    Icon: React.ComponentType<{ className?: string }>,
    errors: FieldError | undefined,
    register: UseFormRegister<SignUpSchemaType>
) {

    const isPasswordField =
        htmlFor === "password" ||
        htmlFor === "confirmPassword";
    const labelText =
        htmlFor === "username"
            ? "Nome de usuário"
            : htmlFor === "email"
                ? "E-mail"
                : htmlFor === "password"
                    ? "Senha"
                    : "Confirmar senha";

    return (
        <div className="space-y-1 w-full">
            <Label
                htmlFor={htmlFor}
                className="flex items-center gap-2 text-base"
            >
                <Icon className="h-4 w-4 text-neutral-500" />
                {labelText}
            </Label>

            {isPasswordField ? (
                <PasswordInput
                    register={register} name={htmlFor} />
            ) : (
                <Input
                    id={htmlFor}
                    {...register(htmlFor)}
                    placeholder={placeholder}
                    className="w-full !text-base"
                />
            )}

            <p className="mt-1 max-w-full break-words text-sm text-red-500">
                {errors?.message}
            </p>
        </div>
    );
}

type ConsentField = "acceptPrivacyPolicy" | "declaresLegalAge";

function ConsentCheckbox({
    name,
    control,
    error,
    children,
}: {
    name: ConsentField;
    control: Control<SignUpSchemaType>;
    error: FieldError | undefined;
    children: React.ReactNode;
}) {
    const errorId = `${name}-error`;
    return (
        <div className="space-y-1">
            <Controller
                name={name}
                control={control}
                render={({ field }) => (
                    <div className="flex items-start gap-3">
                        <Checkbox
                            id={name}
                            ref={field.ref}
                            checked={field.value}
                            onCheckedChange={(checked) => field.onChange(checked === true)}
                            onBlur={field.onBlur}
                            aria-invalid={!!error}
                            aria-describedby={error ? errorId : undefined}
                            className="mt-0.5"
                        />
                        <Label
                            htmlFor={name}
                            className="block text-sm font-normal leading-snug text-neutral-700"
                        >
                            {children}
                        </Label>
                    </div>
                )}
            />
            <p id={errorId} className="max-w-full break-words text-sm text-red-500">
                {error?.message}
            </p>
        </div>
    );
}

export default function SignUpForm() {
    const [emailSent, setEmailSent] = useState(false);
    const [email, setEmail] = useState("your e-mail address");

    const initialState: AuthFormStateModel = { message: null, errors: {} };
    const {
        register,
        control,
        handleSubmit,
        formState: { errors }
    } = useForm<SignUpSchemaType>({
        resolver: zodResolver(signUpSchema),
        defaultValues: {
            email: initialState?.fields_values?.email ?? "",
            username: initialState?.fields_values?.username ?? "",
            password: initialState?.fields_values?.password ?? "",
            confirmPassword: initialState?.fields_values?.confirmPassword ?? "",
            // Caixas de aceite sempre começam desmarcadas.
            acceptPrivacyPolicy: false,
            declaresLegalAge: false,
        },
    });

    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleOnSubmit(signUpData: SignUpSchemaType) {
        setIsSubmitting(true);
        // await fetch("/api/dev/delete-all-users", { method: "DELETE" }); // TODO: Remove this row later
        // Os campos de aceite não são colunas do usuário, então não constam do
        // tipo gerado pelo cliente do Better Auth; são enviados no corpo e
        // validados novamente no servidor (src/lib/auth-consent.ts).
        const signUpBody = {
            email: signUpData.email,
            name: signUpData.username,
            password: signUpData.password,
            acceptPrivacyPolicy: signUpData.acceptPrivacyPolicy,
            declaresLegalAge: signUpData.declaresLegalAge,
            privacyPolicyVersion: CURRENT_PRIVACY_POLICY_VERSION,
        } as Parameters<typeof authClient.signUp.email>[0];
        await authClient.signUp.email(signUpBody, {

            onSuccess: () => {
                toast.success("Cadastro realizado com sucesso!", { description: "Faça login para começar." })
                setEmail(signUpData.email);
                setEmailSent(true);
            },
            onError: (ctx) => {
                let message: string = "";
                let description: string = "";
                const consentError = Object.values(SIGN_UP_CONSENT_ERRORS)
                    .find((consent) => consent.code === ctx.error.code);
                if (ctx.error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
                    message = "Usuário já existe";
                    description = "Tente fazer login em vez disso.";
                }
                else if (consentError) {
                    message = "Não foi possível concluir o cadastro.";
                    description = consentError.message;
                }
                else {
                    message = "Ocorreu um erro durante o cadastro.";
                    description = "Tente novamente com outro e-mail ou entre em contato com o suporte se o problema persistir."
                }
                toast.error(message, { description: description })
            },

        });
        setIsSubmitting(false);
    }
    return (
        !emailSent ? (
            <form
                onSubmit={handleSubmit(handleOnSubmit)}
                noValidate
                className="flex w-full min-w-[22rem] items-center justify-center"
            >
                <div className="w-full min-w-0">
                    <Card className="w-full gap-5 rounded-2xl border border-white/10 bg-white py-6 shadow-2xl sm:rounded-3xl">
                        <CardHeader className="space-y-2 px-5 text-center sm:px-8">
                            <CardTitle className="text-2xl sm:text-3xl">
                                Cadastre-se
                            </CardTitle>

                            <CardDescription className="text-base">
                                Comece a acompanhar suas experiências de compra
                            </CardDescription>
                        </CardHeader>

                        <CardContent className="flex flex-col gap-5 px-5 sm:px-8">
                            {/* <div className="grid gap-5"> */}

                            {createLabelsAndInputs("username", "Seu nome de usuário", User, errors.username, register)}

                            {createLabelsAndInputs("email", "voce@exemplo.com", Mail, errors.email, register)}

                            {createLabelsAndInputs("password", "Mínimo de 8 caracteres", Lock, errors.password, register)}

                            {createLabelsAndInputs("confirmPassword", "Confirme sua senha", Lock, errors.confirmPassword, register)}

                            {/* ACEITE DA POLÍTICA E DECLARAÇÃO DE IDADE */}
                            <div className="space-y-3">
                                <ConsentCheckbox
                                    name="acceptPrivacyPolicy"
                                    control={control}
                                    error={errors.acceptPrivacyPolicy}
                                >
                                    Li e concordo com a{" "}
                                    <Link
                                        href={PRIVACY_POLICY_PATH}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-medium text-blue-600 underline hover:text-blue-700"
                                    >
                                        Política de Privacidade
                                    </Link>
                                    .
                                </ConsentCheckbox>

                                <ConsentCheckbox
                                    name="declaresLegalAge"
                                    control={control}
                                    error={errors.declaresLegalAge}
                                >
                                    Declaro ter 18 anos ou mais.
                                </ConsentCheckbox>
                            </div>

                            {/* </div> */}


                            {/* BUTTON */}
                            <Button className='w-full h-11 text-base bg-blue-500 hover:bg-blue-700'
                                type="submit"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ?
                                    (
                                        <>
                                            <Loader2 className="h-5 w-5 animate-spin" />
                                            <span>Criando conta...</span>
                                        </>
                                    ) :
                                    (
                                        <>
                                            Criar conta
                                            <ArrowRightIcon className="h-5 w-5" />
                                        </>
                                    )}
                            </Button>

                            {/* GOOGLE */}
                            {/* <Button
                        variant="outline"
                        className="h-11 w-full text-base"
                    >
                        Continue with Google
                    </Button> */}

                            {/* FOOTER */}
                            <p className="text-center text-sm text-muted-foreground">
                                Já tem uma conta?{" "}
                                <Link
                                    href="/sign-in"
                                    className="font-medium text-blue-600 hover:underline"
                                >
                                    Entrar
                                </Link>
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </form>) :
            (
                <VerifyEmailPage email={email} />
            )
    );
}