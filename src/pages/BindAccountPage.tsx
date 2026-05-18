import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useSupabase, useSupabaseAuth } from "@/src/hooks/useSupabase";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { useToast } from "@/src/hooks/useToast";
import { ChevronLeft, ShieldCheck, Loader2, ShieldAlert } from "lucide-react";
import { Progress } from "@/src/components/ui/progress";

export default function BindAccountPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useSupabaseAuth();
  const supabase = useSupabase();

  const passwordStrength = useMemo(() => {
    if (!password) return 0;
    let strength = 0;
    if (password.length >= 8) strength += 1;
    if (/[a-z]/.test(password)) strength += 1;
    if (/[A-Z]/.test(password)) strength += 1;
    if (/[0-9]/.test(password)) strength += 1;
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    return (strength / 5) * 100;
  }, [password]);

  const strengthColor = useMemo(() => {
    if (passwordStrength < 40) return "bg-red-500";
    if (passwordStrength < 80) return "bg-yellow-500";
    return "bg-green-500";
  }, [passwordStrength]);

  const strengthText = useMemo(() => {
    if (!password) return "";
    if (passwordStrength < 40) return "Weak";
    if (passwordStrength < 80) return "Fair";
    return "Strong";
  }, [passwordStrength, password]);

  const handleBind = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !email || !password) return;
    
    if (passwordStrength < 60) {
      toast({ variant: "destructive", title: "Weak Password", description: "Please use a stronger password with a mix of characters." });
      return;
    }

    setLoading(true);
    try {
      // In Supabase, moving from anonymous/guest to permanent email/password
      // is usually done by updating the user.
      const { data, error } = await supabase.auth.updateUser({
        email,
        password
      });

      if (error) throw error;
      
      // Update the profile as well
      await supabase
        .from("profiles")
        .update({ email })
        .eq("id", user.id);

      toast({
        title: "Account Secured",
        description: "Your account is now linked to your email.",
      });
      navigate("/settings");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Binding Failed",
        description: error.message || "Could not link account. Email might already be in use.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-white min-h-screen flex flex-col select-none">
      <header className="px-4 h-16 flex items-center justify-between border-b sticky top-0 bg-white z-50">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full">
          <ChevronLeft className="w-6 h-6 text-black" />
        </Button>
        <h1 className="text-base font-black text-black">Bind Account</h1>
        <div className="w-10" />
      </header>

      <main className="flex-1 p-8 space-y-10">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-16 h-16 bg-blue-50 rounded-[2.2rem] flex items-center justify-center">
            <ShieldCheck className="w-10 h-10 text-[#00A2FF]" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-black tracking-tight">Secure Your Profile</h2>
            <p className="text-xs font-bold text-gray-400 leading-relaxed px-4">
              Add an email and password to ensure you never lose your coins, matches, and diamonds.
            </p>
          </div>
        </div>

        <form onSubmit={handleBind} className="space-y-8">
          <div className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Email Address</Label>
              <Input 
                type="email" 
                placeholder="your@email.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                className="rounded-2xl h-14 border-gray-100 bg-gray-50 focus:bg-white text-sm font-bold"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Password</Label>
              <Input 
                type="password" 
                placeholder="Min 8 characters" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
                className="rounded-2xl h-14 border-gray-100 bg-gray-50 focus:bg-white text-sm font-bold"
              />
              {password && (
                <div className="px-1 pt-2 space-y-2 animate-in fade-in slide-in-from-top-1 duration-300">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Strength: {strengthText}</span>
                    {passwordStrength >= 80 ? <ShieldCheck className="w-3 h-3 text-green-500" /> : <ShieldAlert className="w-3 h-3 text-red-400" />}
                  </div>
                  <Progress value={passwordStrength} className="h-1" indicatorClassName={strengthColor} />
                  <p className="text-[8px] text-gray-400 font-medium">Mix uppercase, lowercase, numbers & symbols</p>
                </div>
              )}
            </div>
          </div>

          <Button 
            type="submit" 
            disabled={loading}
            className="w-full h-16 rounded-full bg-[#00A2FF] hover:bg-[#0081CC] text-white font-black uppercase tracking-widest text-sm shadow-xl active:scale-95 transition-all mt-4"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Bind Account"}
          </Button>
        </form>
      </main>

      <footer className="p-10 text-center">
        <p className="text-[10px] font-bold text-gray-300 leading-relaxed uppercase tracking-[0.2em]">
          MatchFlow v1.2.0 • Security
        </p>
      </footer>
    </div>
  );
}
