import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/src/components/ui/button";
import { ChevronLeft } from "lucide-react";

export default function PrivacyPolicyPage() {
  const navigate = useNavigate();

  return (
    <div className="flex-1 bg-white min-h-screen flex flex-col select-none">
      <header className="px-4 h-16 flex items-center border-b sticky top-0 bg-white z-50">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full">
          <ChevronLeft className="w-6 h-6 text-black" />
        </Button>
        <h1 className="text-lg font-bold text-black ml-2 uppercase tracking-tighter">Privacy Policy</h1>
      </header>

      <main className="flex-1 p-6 space-y-8 overflow-y-auto pb-24">
        <div className="space-y-4">
          <div className="h-1 w-12 bg-blue-500 rounded-full" />
          <h2 className="text-2xl font-black text-black tracking-tight leading-none uppercase">Your privacy is<br/>our heartbeat.</h2>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest leading-loose">
            MatchFlow is built on trust and transparency. We handle your data like we handle your heart: with total care and security.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-black uppercase tracking-tight">1. Information We Collect</h2>
          <p className="text-[13px] text-gray-600 leading-relaxed font-medium">
            We collect information you provide directly to us, such as your name, date of birth, gender, country, and profile photos. We also collect data about your interactions within the app to improve your experience.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-black uppercase tracking-tight">2. How We Use Your Information</h2>
          <p className="text-[13px] text-gray-600 leading-relaxed font-medium">
            We use the information to provide, maintain, and improve our services, including matching you with other users based on your preferences and location through our real-time MatchFlow engine.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-black uppercase tracking-tight">3. Data Sharing</h2>
          <p className="text-[13px] text-gray-600 leading-relaxed font-medium">
            Your profile information (name, age, photo, bio) is visible to other users of the service. We do not sell your personal data to third parties. We take security seriously and verify identities to ensure a safer community.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-black uppercase tracking-tight">4. Data Security</h2>
          <p className="text-[13px] text-gray-600 leading-relaxed font-medium">
            We take reasonable measures to protect your personal information from loss, theft, and unauthorized access. Identity verification helps ensuring a respectful community.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-black uppercase tracking-tight">5. Your Choices</h2>
          <p className="text-[13px] text-gray-600 leading-relaxed font-medium">
            You can update your profile information at any time. You can also request the deletion of your account through the app settings, which will remove your personal data from our active servers within 30 days.
          </p>
        </section>
      </main>

      <footer className="p-8 text-center bg-gray-50/50">
        <p className="text-[9px] font-bold text-gray-300 uppercase tracking-[0.3em] leading-relaxed">
          Last Updated June 2024 • Secured by MatchFlow Global
        </p>
      </footer>
    </div>
  );
}
