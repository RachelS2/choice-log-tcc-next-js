import type { Metadata } from "next";
import LandingHeaderClient from "@/components/landing/landing-header-client";
import Footer from "@/components/landing/footer";

export const metadata: Metadata = {
    title: "Política de Privacidade | ChoiceLog",
    description: "Como o ChoiceLog trata os seus dados pessoais.",
};

export default function PrivacyPolicyLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
            <LandingHeaderClient userIsLoggedIn={false} />

            {children}

            <Footer />
        </div>
    );
}
