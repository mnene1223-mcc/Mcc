import React, { useMemo, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSupabase, useSupabaseAuth } from "@/src/hooks/useSupabase";
import { Button } from "@/src/components/ui/button";
import { ChevronLeft, X, Coins, Trophy, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { useToast } from "@/src/hooks/useToast";

interface UserProfile {
  id: string;
  check_in_streak?: number;
  last_check_in_date?: string;
}

export default function TaskCenterPage() {
  const navigate = useNavigate();
  const supabase = useSupabase();
  const { user } = useSupabaseAuth();
  const { toast } = useToast();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const days = [
    { day: "1st", reward: 2 },
    { day: "2nd", reward: 2 },
    { day: "3rd", reward: 5 },
    { day: "4th", reward: 2 },
    { day: "5th", reward: 2 },
    { day: "6th", reward: 2 },
    { day: "7th", reward: 10 },
  ];

  useEffect(() => {
    if (!user?.id) return;
    
    async function fetchProfile() {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, check_in_streak, last_check_in_date")
          .eq("id", user.id)
          .single();
          
        if (data) setProfile(data);
      } catch (err) {
        console.error("Profile fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    
    fetchProfile();
  }, [supabase, user?.id]);

  const hasCheckedInToday = useMemo(() => {
    if (!profile?.last_check_in_date) return false;
    
    const lastDate = new Date(profile.last_check_in_date);
    const today = new Date();
    
    return (
      lastDate.getDate() === today.getDate() &&
      lastDate.getMonth() === today.getMonth() &&
      lastDate.getFullYear() === today.getFullYear()
    );
  }, [profile?.last_check_in_date]);

  const currentStreak = profile?.check_in_streak || 0;

  const handleCheckIn = async () => {
    if (!user?.id || hasCheckedInToday || isProcessing) return;
    
    setIsProcessing(true);
    const streakIndex = currentStreak % 7;
    const rewardAmount = days[streakIndex].reward;
    
    try {
      // 1. Update Profile (Streak and Date)
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          last_check_in_date: new Date().toISOString(),
          check_in_streak: currentStreak + 1
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      // 2. Fetch current balance to update it
      const { data: balanceData } = await supabase
        .from("balances")
        .select("coins")
        .eq("id", user.id)
        .single();
      
      const currentCoins = balanceData?.coins || 0;

      // 3. Update Balance
      const { error: balanceError } = await supabase
        .from("balances")
        .update({
          coins: currentCoins + rewardAmount,
          updated_at: new Date().toISOString()
        })
        .eq("id", user.id);

      if (balanceError) throw balanceError;

      // 4. Log to Coin History
      await supabase.from("coin_history").insert({
        user_id: user.id,
        amount: rewardAmount,
        type: 'task',
        description: 'Daily Check-in Reward',
        created_at: new Date().toISOString()
      });

      // Update local state
      setProfile({
        ...profile!,
        last_check_in_date: new Date().toISOString(),
        check_in_streak: currentStreak + 1
      });

      toast({ 
        title: "Check-in Successful!", 
        description: `You earned ${rewardAmount} coins. Keep it up!` 
      });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message || "Action failed." });
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
     return (
        <div className="flex-1 bg-[#F8F9FA] min-h-screen flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#00A2FF]" />
        </div>
     );
  }

  return (
    <div className="flex-1 bg-[#F8F9FA] min-h-screen pb-10 select-none">
      <header className="bg-[#00A2FF] h-32 relative px-4 pt-12">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="text-white rounded-full hover:bg-white/20">
            <ChevronLeft className="w-6 h-6" />
          </Button>
          <h1 className="text-xl font-bold text-white tracking-tight uppercase">Task Center</h1>
          <Button variant="ghost" size="icon" onClick={() => navigate("/home")} className="text-white rounded-full hover:bg-white/20">
            <X className="w-6 h-6" />
          </Button>
        </div>
      </header>

      <main className="mt-8 px-4 space-y-6">
        <section className="bg-white p-6 rounded-3xl shadow-sm border border-black/5">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              <h2 className="text-xs font-bold text-black uppercase tracking-widest">Daily Check-in</h2>
            </div>
            <span className="text-[10px] font-semibold text-gray-400">Total: {currentStreak} Days</span>
          </div>
          
          <div className="grid grid-cols-4 gap-3">
            {days.map((d, i) => {
              const isChecked = i < (currentStreak % 7) || (currentStreak > 0 && currentStreak % 7 === 0 && i < 7);
              const isToday = hasCheckedInToday && (i === (currentStreak - 1) % 7);
              
              return (
                <div 
                  key={i} 
                  className={cn(
                    "aspect-square rounded-2xl flex flex-col items-center justify-center border-2 transition-all", 
                    (isChecked || isToday) ? "bg-green-50 border-green-200" : "bg-gray-50 border-transparent"
                  )}
                >
                  {(isChecked || isToday) ? (
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                  ) : (
                    <>
                      <Coins className="w-5 h-5 text-yellow-500 mb-1" />
                      <span className="text-[10px] font-semibold text-gray-500">+{d.reward}</span>
                    </>
                  )}
                  <span className="text-[8px] font-medium text-gray-400 uppercase mt-1">{d.day}</span>
                </div>
              );
            })}
          </div>
          
          <Button 
            onClick={handleCheckIn} 
            disabled={hasCheckedInToday || isProcessing}
            className={cn(
              "w-full mt-6 h-14 rounded-full text-white font-bold uppercase tracking-widest text-sm shadow-lg active:scale-95 transition-all outline-none", 
              (hasCheckedInToday || isProcessing) ? "bg-gray-300 shadow-none cursor-default" : "bg-[#00A2FF] shadow-blue-100"
            )}
          >
            {isProcessing ? <Loader2 className="animate-spin" /> : (hasCheckedInToday ? "Already Checked-in" : "Check-in Now")}
          </Button>
        </section>

        <div className="text-center py-10 px-6 opacity-30">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">
            More tasks coming soon! Check in daily to grow your streak.
          </p>
        </div>
      </main>
    </div>
  );
}
