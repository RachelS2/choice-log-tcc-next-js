import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CURRENT_PRIVACY_POLICY_VERSION, PRIVACY_POLICY_PATH } from "@/lib/privacy-policy";

// Mantém a Política de Privacidade acessível depois do cadastro.
export default function PrivacySection() {
    return (
        <Card className="bg-white backdrop-blur-md py-4 shadow-lg">
            <CardHeader>
                <CardTitle className="text-lg text-neutral-950">
                    Privacidade
                </CardTitle>
                <CardDescription>
                    Saiba como o ChoiceLog trata os seus dados pessoais.
                </CardDescription>
            </CardHeader>

            <CardContent className="px-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <ShieldCheck className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="font-medium">Política de Privacidade</p>
                            <p className="text-sm text-neutral-500">
                                Versão vigente: {CURRENT_PRIVACY_POLICY_VERSION}
                            </p>
                        </div>
                    </div>

                    <Link
                        href={PRIVACY_POLICY_PATH}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 w-full items-center justify-center rounded-md border bg-white/80 px-3 text-sm font-medium text-blue-500 shadow-md hover:text-blue-600 sm:w-24"
                    >
                        Ler
                    </Link>
                </div>
            </CardContent>
        </Card>
    );
}
