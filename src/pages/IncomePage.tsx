import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSupabase, useSupabaseAuth } from "@/src/hooks/useSupabase";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { ChevronLeft, Gem, History, Coins, ArrowRightLeft, Loader2 } from "lucide-react";
import { useToast } from "@/src/hooks/useToast";
import { cn } from "@/src/lib/utils";

export default function IncomePage() {
  const navigate = useNavigate();
  const { user } = useSupabaseAuth();
  const supabase = useSupabase();
  const { toast } = useToast();
  
  const [balances, setBalances] = useState({ coins: 0, diamonds: 0 });
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [diamondsToConvert, setDiamondsToConvert] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    
    async function fetchBalances() {
      try {
        const { data, error } = await supabase
          .from("balances")
          .select("coins, diamonds")
          .eq("id", user.id)
          .single();
          
        if (data) {
          setBalances({
            coins: data.coins || 0,
            diamonds: Number(data.diamonds) || 0
          });
        }
      } catch (err) {
        console.error("Balance fetch error:", err);
      } finally {
        setBalanceLoading(false);
      }
    }
    
    fetchBalances();
  }, [supabase, user?.id]);

  const diamondBalance = balances.diamonds;
  const conversionRate = 0.09; // 1000 diamonds = 90 coins
  const minDiamonds = 1000;
  const expectedCoins = Math.floor(Number(diamondsToConvert) * conversionRate);

  const handleConvert = async () => {
    const amount = Number(diamondsToConvert);
    if (isNaN(amount) || amount < minDiamonds) {
      toast({ variant: "destructive", title: "Invalid Amount", description: `Minimum conversion is ${minDiamonds} diamonds.` });
      return;
    }
    if (amount > diamondBalance) {
      toast({ variant: "destructive", title: "Insufficient Balance" });
      return;
    }

    setIsProcessing(true);
    try {
      // 1. Update Balances (Atomic update ideally)
      const { error: balanceError } = await supabase
        .from("balances")
        .update({
          diamonds: balances.diamonds - amount,
          coins: balances.coins + expectedCoins,
          updated_at: new Date().toISOString()
        })
        .eq("id", user?.id);

      if (balanceError) throw balanceError;

      // 2. Log Diamond History
      await supabase
        .from("diamond_history")
        .insert({
          user_id: user?.id,
          amount: -amount,
          type: 'conversion',
          description: `Converted to ${expectedCoins} coins`,
          created_at: new Date().toISOString()
        });

      // 3. Log Coin History
      await supabase
        .from("coin_history")
        .insert({
          user_id: user?.id,
          amount: expectedCoins,
          type: 'conversion',
          description: `Converted from ${amount} diamonds`,
          created_at: new Date().toISOString()
        });

      // Update local state
      setBalances({
        coins: balances.coins + expectedCoins,
        diamonds: balances.diamonds - amount
      });

      toast({ title: "Success!", description: `Added ${expectedCoins} coins to your wallet.` });
      setDiamondsToConvert("");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message || "Conversion failed." });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-1 bg-white min-h-screen flex flex-col relative overflow-hidden select-none">
      <header className="px-4 h-16 flex items-center justify-between border-b bg-white sticky top-0 z-50">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full">
          <ChevronLeft className="w-6 h-6 text-black" />
        </Button>
        <h1 className="text-sm font-bold text-black uppercase tracking-widest">My Income</h1>
        <Button variant="ghost" size="icon" onClick={() => navigate("/income/history")} className="rounded-full">
          <History className="w-5 h-5 text-black" />
        </Button>
      </header>

      <main className="flex-1 p-6 space-y-8">
        <div className="bg-gradient-to-br from-[#00A2FF] to-[#0081CC] p-8 rounded-[2.5rem] shadow-xl text-white relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-2">Total Diamonds</p>
            <div className="flex items-center gap-3">
              <Gem className="w-8 h-8 fill-blue-200" />
              <h2 className="text-4xl font-bold tracking-tight">
                {balanceLoading ? "..." : diamondBalance.toLocaleString()}
              </h2>
            </div>
          </div>
          <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-white/10 rounded-full blur-3xl" />
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between items-center ml-1">
              <Label className="text-[10px] font-bold uppercase text-gray-400">Convert Diamonds to Coins</Label>
              <span className="text-[9px] font-bold text-[#00A2FF] uppercase tracking-widest">Min: {minDiamonds}</span>
            </div>
            <div className="relative">
              <Input
                type="number"
                placeholder="0"
                value={diamondsToConvert}
                onChange={(e) => setDiamondsToConvert(e.target.value)}
                className="rounded-2xl h-16 pl-12 border-gray-100 bg-gray-50 text-lg font-bold"
              />
              <Gem className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-400" />
            </div>
          </div>

          {Number(diamondsToConvert) > 0 && (
            <div className="p-5 rounded-2xl border bg-blue-50 border-blue-100 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-3">
                <Coins className="w-5 h-5 text-yellow-500" />
                <span className="text-[10px] font-bold text-black uppercase tracking-widest">You'll Receive</span>
              </div>
              <span className="text-xl font-bold text-blue-600">
                +{expectedCoins} Coins
              </span>
            </div>
          )}

          <Button
            className="w-full h-16 rounded-full bg-[#00A2FF] hover:bg-[#0081CC] text-white font-bold uppercase tracking-widest text-sm shadow-xl active:scale-95 transition-all mt-4"
            onClick={handleConvert}
            disabled={isProcessing || !diamondsToConvert || Number(diamondsToConvert) < minDiamonds}
          >
            {isProcessing ? <Loader2 className="animate-spin" /> : (
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5" />
                Convert to Coins
              </div>
            )}
          </Button>
        </div>

        <div className="p-6 bg-gray-50 rounded-3xl space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
              <span className="text-[10px] font-bold text-blue-600">i</span>
            </div>
            <p className="text-[11px] font-medium text-gray-500 leading-relaxed">
              Conversion Rate: 1000 Diamonds = 90 Coins. Coins can be used to chat and send gifts to other users.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
              <span className="text-[10px] font-bold text-blue-600">i</span>
            </div>
            <p className="text-[11px] font-medium text-gray-500 leading-relaxed">
              Need to withdraw cash? Approved Agency members can convert diamonds to KES in the <span className="text-[#00A2FF] font-bold">Agency Wallet</span>.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
