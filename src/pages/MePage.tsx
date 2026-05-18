import React, { useMemo, useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useSupabaseAuth, useSupabase } from "@/src/hooks/useSupabase";
import { BottomNav } from "@/src/components/layout/BottomNav";
import { Button } from "@/src/components/ui/button";
import { 
  Settings, 
  ChevronRight, 
  Copy, 
  Check, 
  BadgeCheck, 
  Headphones, 
  Pencil,
  CircleDollarSign,
  ShieldCheck,
  Gem,
  Loader2,
  Trophy,
  Users,
  Briefcase,
  UserPlus,
  Wallet,
  Shield
} from "lucide-react";
import { useToast } from "@/src/hooks/useToast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { cn } from "@/src/lib/utils";

interface UserProfile {
  id: string;
  name: string;
  photo_url: string;
  match_flow_id?: string;
  is_verified?: boolean;
  onboarding_complete?: boolean;
  is_admin?: boolean;
  is_coin_seller?: boolean;
  is_agent?: boolean;
  gender?: string;
  agency_id?: string;
  agency_status?: 'none' | 'pending' | 'approved' | 'rejected';
}

function JoinAgencyDialog({ userId }: { userId: string }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const supabase = useSupabase();

  const handleJoin = async () => {
    if (code.length !== 5) return;
    setLoading(true);
    
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ 
          agency_id: code, 
          agency_status: 'pending' 
        })
        .eq("id", userId);

      if (error) throw error;
      
      toast({ title: "Success", description: "Application sent to agent!" });
      setOpen(false);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-20 bg-pink-500 hover:bg-pink-600 rounded-2xl border-none shadow-xl flex flex-col items-center justify-center gap-1 text-white active:scale-95 transition-all col-span-2 mt-4">
          <UserPlus className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase tracking-widest">Join Agency</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl p-8 max-w-[90vw] select-none">
        <DialogHeader className="items-center text-center">
          <DialogTitle className="text-xl font-bold">Enter Agency Code</DialogTitle>
          <DialogDescription className="text-xs font-medium">Ask your agent for their 5-digit code.</DialogDescription>
        </DialogHeader>
        <div className="py-6">
          <Input 
            maxLength={5} 
            placeholder="e.g. 54321" 
            value={code} 
            onChange={(e) => setCode(e.target.value)} 
            className="rounded-2xl h-16 text-center text-2xl font-bold tracking-[0.5em]" 
          />
        </div>
        <Button onClick={handleJoin} disabled={loading || code.length !== 5} className="w-full h-14 bg-pink-500 rounded-full font-bold uppercase tracking-widest">
          {loading ? <Loader2 className="animate-spin" /> : "Apply Now"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function AgencyDashboardDialog({ user }: { user: UserProfile }) {
  const [agencyName, setAgencyName] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const supabase = useSupabase();

  const handleCreate = async () => {
    setLoading(true);
    try {
      const code = Math.floor(10000 + Math.random() * 90000).toString();
      const { error } = await supabase
        .from("profiles")
        .update({ 
          is_agent: true, 
          agency_id: code 
        })
        .eq("id", user.id);

      if (error) throw error;
      toast({ title: "Agency Created", description: `Your code is ${code}` });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="h-20 bg-blue-600 hover:bg-blue-700 rounded-2xl border-none shadow-xl flex flex-col items-center justify-center gap-1 text-white active:scale-95 transition-all col-span-2 mt-4">
          <Briefcase className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase tracking-widest">Agency Center</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl p-8 max-w-[90vw] select-none">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Agency Management</DialogTitle>
        </DialogHeader>
        <div className="py-6 space-y-4">
          {user.agency_id && user.is_agent ? (
            <div className="text-center space-y-4">
              <div className="bg-blue-50 p-6 rounded-3xl">
                <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-2">Your Agency Code</p>
                <h3 className="text-4xl font-bold text-blue-600 tracking-[0.2em]">{user.agency_id}</h3>
              </div>
              <Button asChild className="w-full h-14 bg-blue-600 rounded-full font-bold uppercase tracking-widest">
                <Link to="/agency/manage">Manage Members</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <Input 
                placeholder="Agency Name" 
                value={agencyName} 
                onChange={(e) => setAgencyName(e.target.value)} 
                className="rounded-2xl h-14" 
              />
              <Button onClick={handleCreate} disabled={loading} className="w-full h-14 bg-blue-600 rounded-full font-bold uppercase tracking-widest">
                {loading ? <Loader2 className="animate-spin" /> : "Create Agency"}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function MePage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, isInitialized } = useSupabaseAuth();
  const supabase = useSupabase();
  const { toast } = useToast();
  
  const [copied, setCopied] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [balances, setBalances] = useState({ coins: 0, diamonds: 0, is_verified: false });

  useEffect(() => {
    if (isInitialized && !authLoading && !user) {
      navigate("/", { replace: true });
    }
  }, [user, authLoading, isInitialized, navigate]);

  useEffect(() => {
    if (user) {
      setProfileLoading(true);
      supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single()
        .then(({ data }) => {
          if (data) {
            setProfile(data);
            if (!data.onboarding_complete) {
              navigate("/onboarding", { replace: true });
            }
          }
          setProfileLoading(false);
        });

      // Realtime Balance Subscription
      const channel = supabase
        .channel(`balances:${user.id}`)
        .on("postgres_changes", { 
          event: "*", 
          schema: "public", 
          table: "balances", 
          filter: `id=eq.${user.id}` 
        }, (payload: any) => {
          if (payload.new) {
            setBalances({ 
              coins: payload.new.coins || 0, 
              diamonds: Number(payload.new.diamonds) || 0,
              is_verified: !!payload.new.is_verified 
            });
          }
        })
        .subscribe();

      // Initial Balance Fetch
      supabase
        .from("balances")
        .select("*")
        .eq("id", user.id)
        .single()
        .then(({ data }) => {
          if (data) {
            setBalances({ 
              coins: data.coins || 0, 
              diamonds: Number(data.diamonds) || 0,
              is_verified: !!data.is_verified 
            });
          }
        });

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user, supabase, navigate]);

  const handleCopyId = () => {
    if (profile?.match_flow_id) {
      navigator.clipboard.writeText(profile.match_flow_id);
      setCopied(true);
      toast({ title: "Copied!" });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (authLoading || (profileLoading && !profile)) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-[#F8F9FA]">
        <Loader2 className="w-8 h-8 animate-spin text-[#00A2FF]" />
      </div>
    );
  }

  if (!user && isInitialized) return null;

  const isVerified = balances.is_verified || profile?.is_verified;

  return (
    <div className="flex-1 pb-24 bg-[#F8F9FA] min-h-screen relative overflow-x-hidden select-none">
      <div className="absolute top-0 left-0 w-full h-[280px] bg-[#00A2FF] z-0" />
      <div className="relative z-10">
        <header className="relative pt-12 pb-10 px-6 flex flex-col items-center text-center">
          <div className="absolute top-6 right-6">
            <div className="bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10 shadow-sm flex items-center gap-1.5">
              <span className="text-[9px] font-bold text-white uppercase">
                {profile?.is_admin ? "SYSTEM ADMIN" : (profile?.is_agent ? "AGENCY AGENT" : (profile?.is_coin_seller ? "COIN SELLER" : "VERIFIED USER"))}
              </span>
            </div>
          </div>
          <div className="relative mb-4">
            <div className="relative w-28 h-28 rounded-full shadow-2xl overflow-hidden bg-muted">
              {profile?.photo_url && <img src={profile.photo_url} alt={profile.name} className="w-full h-full object-cover" />}
            </div>
            <button 
              className="absolute bottom-1 right-1 bg-white p-3 rounded-full shadow-xl border border-black/5" 
              onClick={() => navigate('/edit-profile')}
            >
              <Pencil className="w-4 h-4 text-[#00A2FF]" />
            </button>
          </div>
          <div className="flex items-center justify-center gap-1.5 mb-1 text-white">
            <h2 className="text-xl font-bold tracking-tight">{profile?.name || '...'}</h2>
            {(isVerified || profile?.is_admin) && <BadgeCheck className="w-4 h-4 text-white fill-blue-500" />}
          </div>
          <div className="inline-flex items-center gap-1.5 cursor-pointer" onClick={handleCopyId}>
            <p className="text-white/70 font-semibold text-[9px] uppercase">ID: {profile?.match_flow_id}</p>
            {copied ? <Check className="w-2.5 h-2.5 text-green-300" /> : <Copy className="w-2.5 h-2.5 text-white/50" />}
          </div>
        </header>

        <main className="px-6 space-y-6">
          <div className="grid grid-cols-2 gap-4 relative z-20 -mt-6">
            <Button 
              className="h-20 bg-white hover:bg-gray-50 rounded-2xl border-none shadow-xl flex flex-col items-center justify-center gap-1 text-[#00A2FF]" 
              onClick={() => navigate("/recharge")}
            >
              <div className="flex items-center gap-1.5">
                <CircleDollarSign className="w-5 h-5" />
                <span className="text-sm font-bold">{balances.coins}</span>
              </div>
              <span className="text-[8px] font-bold uppercase opacity-60">Recharge</span>
            </Button>
            <Button 
              className="h-20 bg-white hover:bg-gray-50 rounded-2xl border-none shadow-xl flex flex-col items-center justify-center gap-1 text-black" 
              onClick={() => navigate("/income")}
            >
              <div className="flex items-center gap-1.5">
                <Gem className="w-5 h-5 text-[#4285F4]" />
                <span className="text-sm font-bold">{balances.diamonds.toFixed(0)}</span>
              </div>
              <span className="text-[8px] font-bold uppercase opacity-60">Diamond Balance</span>
            </Button>

            {!isVerified && !profile?.is_admin && (
              <Button onClick={() => navigate("/verify-identity")} className="h-20 bg-white hover:bg-gray-50 rounded-2xl border-none shadow-xl flex flex-col items-center justify-center gap-1 text-indigo-600 active:scale-95 transition-all col-span-2 mt-4">
                <div className="flex items-center gap-2"><Shield className="w-6 h-6" /><span className="text-sm font-bold uppercase tracking-widest">Verify Identity</span></div>
              </Button>
            )}

            {(profile?.is_admin || profile?.is_coin_seller) && (
              <Button onClick={() => navigate("/admin/award-coins")} className="h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl border-none shadow-xl flex flex-col items-center justify-center gap-1 text-white active:scale-95 transition-all col-span-2 mt-4">
                <div className="flex items-center gap-2"><Trophy className="w-6 h-6" /><span className="text-sm font-bold uppercase tracking-widest">Award Coins Tool</span></div>
              </Button>
            )}
            
            {profile?.is_admin && (
              <Button onClick={() => navigate("/admin/manage-roles")} className="h-20 bg-white hover:bg-gray-50 rounded-2xl border-none shadow-xl flex flex-col items-center justify-center gap-1 text-purple-600 active:scale-95 transition-all col-span-2 mt-4">
                <div className="flex items-center gap-2"><Users className="w-6 h-6" /><span className="text-sm font-bold uppercase tracking-widest">Manage Roles</span></div>
              </Button>
            )}
            
            {profile?.is_agent && profile && <AgencyDashboardDialog user={profile} />}
            {profile?.gender === 'female' && profile?.agency_status !== 'approved' && !profile?.is_agent && !profile?.is_admin && <JoinAgencyDialog userId={user?.id || ""} />}
            
            {profile?.agency_status === 'approved' && (
              <Button onClick={() => navigate("/agency/member")} className="h-24 bg-gradient-to-br from-indigo-700 via-blue-600 to-blue-500 rounded-[2.2rem] border-none shadow-2xl flex flex-col items-center justify-center gap-1.5 text-white active:scale-95 transition-all col-span-2 mt-4 relative overflow-hidden group">
                <div className="flex items-center gap-4 relative z-10">
                  <div className="bg-white/15 p-3 rounded-2xl backdrop-blur-md border border-white/10"><Wallet className="w-7 h-7 text-white" /></div>
                  <div className="flex flex-col items-start"><span className="text-base font-black uppercase tracking-widest">Agency Wallet</span></div>
                </div>
              </Button>
            )}
            
            {profile?.agency_status === 'pending' && (
              <div className="col-span-2 bg-yellow-50 p-4 rounded-2xl border border-yellow-100 text-center">
                <p className="text-[10px] font-bold text-yellow-600 uppercase tracking-widest">Agency Application Pending</p>
              </div>
            )}
          </div>
          
          <div className="bg-white rounded-3xl p-2 shadow-sm border border-black/5 overflow-hidden">
            <div className="flex flex-col">
              <Button variant="ghost" className="h-16 justify-between px-5 rounded-none" asChild>
                <Link to="/task-center">
                  <div className="flex items-center gap-4">
                    <div className="bg-yellow-50 p-2.5 rounded-xl"><Trophy className="w-5 h-5 text-yellow-600" /></div>
                    <span className="font-semibold text-xs text-black">Task Center</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300" />
                </Link>
              </Button>
              <Button variant="ghost" className="h-16 justify-between px-5 rounded-none" asChild>
                <Link to="/support">
                  <div className="flex items-center gap-4">
                    <div className="bg-blue-50 p-2.5 rounded-xl"><Headphones className="w-5 h-5 text-blue-600" /></div>
                    <span className="font-semibold text-xs text-black">Support Center</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300" />
                </Link>
              </Button>
              <Button variant="ghost" className="h-16 justify-between px-5 rounded-none" asChild>
                <Link to="/settings">
                  <div className="flex items-center gap-4">
                    <div className="bg-gray-50 p-2.5 rounded-xl"><Settings className="w-5 h-5 text-gray-600" /></div>
                    <span className="font-semibold text-xs text-black">App Settings</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300" />
                </Link>
              </Button>
            </div>
          </div>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
