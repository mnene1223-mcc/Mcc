import React, { useMemo, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useSupabaseAuth, useSupabase } from "@/src/hooks/useSupabase";
import { Card } from "@/src/components/ui/card";
import { BottomNav } from "@/src/components/layout/BottomNav";
import { Target, RotateCw, FileText, ChevronDown, BadgeCheck, Loader2 } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { Button } from "@/src/components/ui/button";

interface UserProfile {
  id: string;
  name: string;
  photo_url: string;
  country: string;
  gender: string;
  dob: string;
  onboarding_complete: boolean;
  is_verified?: boolean;
  blocking?: string[];
  blocked_by?: string[];
}

function calculateAge(dob: string) {
  if (!dob) return 22;
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
}

export default function HomePage() {
  const navigate = useNavigate();
  const { user: currentUser, loading: authLoading, isInitialized } = useSupabaseAuth();
  const supabase = useSupabase();
  
  const [activeTab, setActiveTab] = useState<'Recommend' | 'Nearby'>('Recommend');
  const [isMounted, setIsMounted] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [displayLimit, setDisplayLimit] = useState(10);

  // Fetch Current User Profile
  useEffect(() => {
    async function getProfile() {
      if (!currentUser) {
        if (isInitialized) setInitialLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", currentUser.id)
          .maybeSingle();

        if (error) {
          console.error("Profile fetch error:", error);
          setInitialLoading(false);
          return;
        }

        if (data) {
          setCurrentUserProfile(data);
          setInitialLoading(false);
        } else {
          // No profile found for this user
          setInitialLoading(false);
        }
      } catch (err) {
        console.error("Critical Profile Fetch Error:", err);
        setInitialLoading(false);
      }
    }

    getProfile();
  }, [currentUser, supabase, isInitialized]);

  const fetchUsers = useCallback(async (isManual = false) => {
    if (!supabase) return;
    if (isManual) setIsRefreshing(true);
    
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("onboarding_complete", true)
        .limit(100);
      
      if (error) {
        console.error("Users Fetch Error:", error);
        throw error;
      }

      const fetched = data as UserProfile[];
      
      const blockedList = currentUserProfile 
        ? [...(currentUserProfile.blocking || []), ...(currentUserProfile.blocked_by || [])]
        : [];
      
      const filtered = fetched.filter(u => {
        if (u.id === currentUser?.id) return false;
        if (blockedList.includes(u.id)) return false;
        
        if (currentUserProfile) {
          const genderMatch = currentUserProfile.gender === 'male' 
            ? u.gender === 'female' 
            : (currentUserProfile.gender === 'female' ? u.gender === 'male' : true);
          return genderMatch;
        }
        return true;
      });

      const sorted = filtered.sort(() => Math.random() - 0.5);
      setUsers(sorted);
      sessionStorage.setItem('cached_home_users', JSON.stringify(sorted));
    } catch (err: any) {
      console.error("Final Fetch Error Catch:", err);
      // Helpful hint for user in logs
      if (err.message && err.message.includes("fetch")) {
        console.warn("Possible network error or aborted request. Ensure Supabase URL is correct.");
      }
    } finally {
      setIsRefreshing(false);
      setInitialLoading(false);
    }
  }, [supabase, currentUserProfile, currentUser?.id]);

  useEffect(() => { 
    setIsMounted(true);
    const cached = sessionStorage.getItem('cached_home_users');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.length > 0) {
          setUsers(parsed);
          setInitialLoading(false);
        }
      } catch (e) {
        console.error("Cache parse error", e);
      }
    }
    const savedLimit = sessionStorage.getItem('home_display_limit');
    if (savedLimit) setDisplayLimit(parseInt(savedLimit));
  }, []);

  useEffect(() => {
    if (isMounted) sessionStorage.setItem('home_display_limit', displayLimit.toString());
  }, [displayLimit, isMounted]);

  useEffect(() => {
    if (isInitialized && !authLoading && !currentUser) {
      navigate("/", { replace: true });
      return;
    }
    
    if (currentUserProfile && !currentUserProfile.onboarding_complete) {
      navigate("/onboarding", { replace: true });
      return;
    }

    // Trigger fetch if we are ready
    if (isInitialized && !authLoading && initialLoading && users.length === 0) {
      // We trigger fetchUsers even if currentUserProfile is null to see if we can get anything
      // But it's better to wait a bit for the profile fetch in the top useEffect
      if (currentUserProfile || !currentUser) {
        fetchUsers();
      }
    }
  }, [currentUser, authLoading, isInitialized, currentUserProfile, navigate, users.length, initialLoading, fetchUsers]);

  useEffect(() => {
    const handleScroll = () => sessionStorage.setItem('home_scroll_pos', window.scrollY.toString());
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (isMounted && !initialLoading) {
      const savedPos = sessionStorage.getItem('home_scroll_pos');
      if (savedPos) setTimeout(() => window.scrollTo(0, parseInt(savedPos)), 50);
    }
  }, [isMounted, initialLoading]);

  const handleRefresh = () => {
    fetchUsers(true);
    setDisplayLimit(10);
    sessionStorage.removeItem('home_scroll_pos');
  };

  const filteredUsers = useMemo(() => {
    if (activeTab === 'Nearby' && currentUserProfile) {
      return users.filter(u => u.country === currentUserProfile.country);
    }
    return users;
  }, [users, activeTab, currentUserProfile]);

  const paginatedUsers = useMemo(() => filteredUsers.slice(0, displayLimit), [filteredUsers, displayLimit]);
  const hasMore = paginatedUsers.length < filteredUsers.length;

  if (!isMounted || (authLoading && !users.length)) {
    return (
      <div className="flex-1 bg-white min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-[#00A2FF]" />
      </div>
    );
  }

  return (
    <div className="flex-1 pb-24 bg-[#F9FAFB] min-h-screen relative select-none">
      <div className="absolute top-0 left-0 right-0 z-0 flex flex-col">
        <div className="h-[72px] bg-[#00A2FF] relative overflow-hidden">
          <div className="absolute -right-4 -top-10 rotate-[-12deg] opacity-20 select-none pointer-events-none">
            <span className="text-7xl font-bold text-white whitespace-nowrap">MatchFlow</span>
          </div>
        </div>
        <div className="h-[120px] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.03)]" />
      </div>
      
      <div className="relative z-10 pt-0">
        <div className="px-4 pt-4 pb-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-[#FFB800] to-[#FF8A00] p-4 flex flex-col justify-between h-28 rounded-2xl shadow-lg cursor-pointer active:scale-95 transition-transform">
              <div className="bg-white/30 p-2 rounded-2xl w-fit"><FileText className="w-5 h-5 text-black" /></div>
              <div className="space-y-0.5">
                <h3 className="text-white font-semibold text-sm">Mystery Note</h3>
                <p className="text-white/80 text-[8px] font-bold uppercase tracking-widest">Send a note</p>
              </div>
            </div>

            <div onClick={() => navigate('/task-center')} className="bg-gradient-to-br from-[#A88CFF] to-[#7B61FF] p-4 flex flex-col justify-between h-28 rounded-2xl shadow-lg cursor-pointer active:scale-95 transition-transform">
              <div className="bg-white/30 p-2 rounded-2xl w-fit"><Target className="w-5 h-5 text-black" /></div>
              <div className="space-y-0.5">
                <h3 className="text-white font-semibold text-sm">Task Center</h3>
                <p className="text-white/80 text-[8px] font-bold uppercase tracking-widest">Earn rewards</p>
              </div>
            </div>
          </div>
        </div>

        <div className="sticky top-0 z-40 bg-[#F9FAFB]/90 backdrop-blur-md px-5 pt-3 pb-3 border-b border-black/5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <button 
                onClick={() => setActiveTab('Recommend')} 
                className={cn("text-sm font-semibold transition-all", activeTab === 'Recommend' ? "text-[#00A2FF]" : "text-gray-400")}
              >
                Recommend
              </button>
              <button 
                onClick={() => setActiveTab('Nearby')} 
                className={cn("text-sm font-semibold transition-all", activeTab === 'Nearby' ? "text-[#00A2FF]" : "text-gray-400")}
              >
                Nearby
              </button>
            </div>
            <button 
              onClick={handleRefresh} 
              disabled={isRefreshing} 
              className={cn("p-1.5 text-[#00A2FF] hover:bg-blue-50 rounded-full transition-colors", isRefreshing && "animate-spin opacity-50")}
            >
              <RotateCw className="w-5 h-5" />
            </button>
          </div>
        </div>

        <main className="px-4 pt-3">
          {initialLoading && users.length === 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="aspect-[1/1.2] bg-white animate-pulse rounded-2xl border" />)}
            </div>
          ) : paginatedUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
              <div className="bg-gray-100 p-6 rounded-full">
                <Target className="w-10 h-10 text-gray-400" />
              </div>
              <p className="text-sm font-medium text-gray-500">No users found.</p>
              <Button variant="outline" onClick={handleRefresh} className="rounded-full">Refresh List</Button>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-2 gap-3">
                {paginatedUsers.map((user) => (
                  <Card 
                    key={user.id} 
                    className="relative overflow-hidden border-none aspect-[1/1.2] rounded-2xl group cursor-pointer shadow-xl bg-white" 
                    onClick={() => navigate(`/users/${user.id}`)}
                  >
                    <img 
                      src={user.photo_url || `https://picsum.photos/seed/${user.id}/400/500`} 
                      alt={user.name} 
                      className="w-full h-full object-cover" 
                    />
                    <div 
                      className="absolute top-2.5 right-2.5 bg-[#00A2FF] px-4 py-1.5 rounded-full z-30 text-white font-bold text-[12px] uppercase shadow-md active:scale-95 transition-all" 
                      onClick={(e) => { e.stopPropagation(); navigate(`/chats?startWith=${user.id}`); }}
                    >
                      CHAT
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-90" />
                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-white font-bold text-sm truncate tracking-tight">{user.name}</h4>
                        {user.is_verified && <BadgeCheck className="w-4 h-4 text-[#00A2FF] fill-white shrink-0" />}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="bg-[#006400] text-white font-bold text-[10px] px-2.5 py-0.5 rounded-full">{calculateAge(user.dob)}</span>
                        <span className="bg-white/10 backdrop-blur-md px-2.5 py-0.5 rounded-full text-white font-medium text-[10px] border border-white/20 truncate">{user.country || "Kenya"}</span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
              {hasMore && (
                <div className="flex justify-center pb-8 pt-4">
                  <Button 
                    variant="ghost" 
                    className="text-gray-400 font-bold text-[9px] uppercase tracking-widest gap-2 hover:bg-transparent"
                    onClick={() => setDisplayLimit(prev => prev + 10)}
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                    Show more
                  </Button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
