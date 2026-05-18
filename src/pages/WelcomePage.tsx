import { useState, useEffect } from "react";
import { Button } from "@/src/components/ui/button";
import { Mail, Zap, Loader2 } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { useSupabaseAuth, useSupabase } from "@/src/hooks/useSupabase";
import { motion } from "motion/react";

/**
 * Welcome / Auth Entry Page.
 * Strictly remains invisible (blank) if any session is detected to prevent flickering.
 */
export default function WelcomePage() {
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const supabase = useSupabase();
  const { user, loading: authLoading, isInitialized } = useSupabaseAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Guard: If user lands here but is already logged in, redirect away silently
  useEffect(() => {
    if (isInitialized && user) {
      const checkRedirect = async () => {
        try {
          const { data: profile, error } = await supabase
            .from("profiles")
            .select("onboarding_complete")
            .eq("id", user.id)
            .single();

          if (!error && profile?.onboarding_complete) {
            navigate("/home", { replace: true });
          } else {
            navigate("/onboarding", { replace: true });
          }
        } catch (e) {
          // If check fails, stay blank until router processes next move
        }
      };
      checkRedirect();
    }
  }, [user, isInitialized, navigate, supabase]);

  const handleFastLogin = async () => {
    if (user) {
      navigate("/onboarding?fast=true");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      navigate("/onboarding?fast=true");
    } catch (error) {
      console.error("Login error:", error);
      setLoading(false);
    }
  };

  // CRITICAL: If auth is loading, or we have a user (redirecting), 
  // or the session isn't confirmed as "empty" yet, show nothing.
  if (!mounted || authLoading || !isInitialized || user) {
    return <div className="flex-1 bg-black min-h-screen" />;
  }

  return (
    <div className="relative flex-1 flex flex-col min-h-screen bg-black overflow-hidden">
      {/* Cinematic Background */}
      <div className="absolute inset-0 z-0 scale-105">
        <img 
          src="https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?ixlib=rb-1.2.1&auto=format&fit=crop&w=1920&q=80" 
          alt="Welcome" 
          className="w-full h-full object-cover opacity-70 animate-pulse"
          style={{ animationDuration: '8s' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-transparent" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col px-8 pt-48 pb-16 justify-between items-center text-center">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="flex flex-col items-center space-y-6"
        >
          <div className="space-y-3">
            <h1 className="text-6xl font-bold text-white drop-shadow-2xl tracking-tighter">
              MatchFlow
            </h1>
            <div className="flex items-center justify-center gap-2">
              <div className="h-[1px] w-8 bg-white/20" />
              <p className="text-white/60 font-black text-[10px] uppercase tracking-[0.4em]">
                Connect with Heart
              </p>
              <div className="h-[1px] w-8 bg-white/20" />
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="w-full max-w-sm space-y-4"
        >
          <Button 
            onClick={() => navigate("/login")}
            className="w-full h-16 rounded-3xl bg-white text-black hover:bg-white/90 font-bold text-sm tracking-widest uppercase shadow-2xl active:scale-95 transition-all"
          >
            <div className="flex items-center justify-center gap-3">
              <Mail className="w-5 h-5" />
              Continue with Email
            </div>
          </Button>

          <Button 
            disabled={loading}
            onClick={handleFastLogin}
            variant="ghost"
            className="w-full h-16 rounded-3xl border border-white/20 bg-white/5 backdrop-blur-xl text-white hover:bg-white/10 font-bold text-sm tracking-widest uppercase active:scale-95 transition-all"
          >
            <div className="flex items-center justify-center gap-3">
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Zap className="w-5 h-5 text-yellow-400 fill-yellow-400" />
              )}
              Fast login
            </div>
          </Button>

          <div className="pt-8">
            <p className="text-[10px] text-white/30 font-medium px-8 leading-relaxed">
              By entering, you confirm you are 18+ and agree to our{' '}
              <Link to="/terms" className="text-white/50 underline underline-offset-4 decoration-white/20">Terms</Link>
              {' '}and{' '}
              <Link to="/privacy" className="text-white/50 underline underline-offset-4 decoration-white/20">Privacy Policy</Link>.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
