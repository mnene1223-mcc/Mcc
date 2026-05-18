import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useSupabase, useSupabaseAuth } from "@/src/hooks/useSupabase";
import { Button } from "@/src/components/ui/button";
import { ChevronLeft, ChevronRight, ShieldAlert, Link as LinkIcon, Info, Trash2, CreditCard, Ban, RefreshCw } from "lucide-react";
import { useToast } from "@/src/hooks/useToast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/src/components/ui/alert-dialog";

interface UserProfile {
  is_admin?: boolean;
}

interface SettingItemProps {
  label: string;
  onClick?: () => void;
  href?: string;
  icon?: React.ReactNode;
}

const SettingItem: React.FC<SettingItemProps> = ({ label, onClick, href, icon }) => {
  const content = (
    <div className="flex items-center justify-between py-5 px-6 border-b border-gray-50 active:bg-gray-50 transition-colors cursor-pointer bg-white">
      <div className="flex items-center gap-4">
        {icon}
        <span className="text-[15px] font-medium text-black">{label}</span>
      </div>
      <ChevronRight className="w-5 h-5 text-gray-300" />
    </div>
  );

  if (href) {
    return <Link to={href}>{content}</Link>;
  }

  return <div onClick={onClick}>{content}</div>;
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const supabase = useSupabase();
  const { user } = useSupabaseAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (user) {
      supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .single()
        .then(({ data }) => setProfile(data));
    }
  }, [user, supabase]);

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      navigate("/");
    } catch (error) {
      console.error(error);
    }
  };

  const handleClearCache = async () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) {
          await registration.unregister();
        }
      }

      toast({ 
        title: "Update Forced", 
        description: "App cache cleared and service worker reset. Reloading..." 
      });

      setTimeout(() => {
        window.location.href = window.location.origin + '?v=' + Date.now();
      }, 1500);
    } catch (err) {
      toast({ variant: "destructive", title: "Error clearing cache" });
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;

    try {
      // In Supabase, usually deleting a profile requires a trigger or an edge function
      // for full account deletion since auth.users is protected.
      // For now, we delete the profile and sign out.
      const { error: profileError } = await supabase
        .from("profiles")
        .delete()
        .eq("id", user.id);

      if (profileError) throw profileError;

      await handleSignOut();
      
      toast({
        title: "Account deleted",
        description: "Your profile has been removed.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Deletion failed",
        description: error.message || "Failed to delete account.",
      });
    }
  };

  const settingsList: SettingItemProps[] = [
    { label: "Charge settings", href: "/recharge", icon: <CreditCard className="w-4 h-4 text-blue-500" /> },
    { label: "Blocked List", href: "/settings/blocked", icon: <Ban className="w-4 h-4 text-red-400" /> },
    { label: "About MatchFlow", href: "/about", icon: <Info className="w-4 h-4 text-blue-500" /> },
    { label: "Force Update / Clear Cache", onClick: handleClearCache, icon: <RefreshCw className="w-4 h-4 text-orange-500" /> },
  ];

  return (
    <div className="flex-1 bg-[#F9FAFB] flex flex-col min-h-screen select-none">
      <header className="flex items-center justify-between px-4 h-16 bg-white sticky top-0 z-50 border-b">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full">
          <ChevronLeft className="w-6 h-6 text-black" />
        </Button>
        <h1 className="text-lg font-bold text-black flex-1 text-center pr-10">Settings</h1>
      </header>

      <main className="flex-1">
        <div className="flex flex-col mt-4">
          {user?.is_anonymous && (
            <SettingItem 
              label="Bind Account" 
              href="/settings/bind-account" 
              icon={<LinkIcon className="w-4 h-4 text-[#00A2FF]" />} 
            />
          )}

          {settingsList.map((item, idx) => (
            <SettingItem 
              key={idx} 
              label={item.label}
              href={item.href}
              onClick={item.onClick}
              icon={item.icon}
            />
          ))}
          
          <SettingItem label="Sign Out" onClick={handleSignOut} />
        </div>
      </main>

      <footer className="pb-10 pt-20 px-6">
        <div className="flex items-center justify-center gap-4 text-[11px] text-gray-400 font-medium uppercase tracking-widest">
          <Link to="/privacy" className="hover:text-black">Privacy</Link>
          <span className="opacity-20">•</span>
          <Link to="/terms" className="hover:text-black">Terms</Link>
          {!profile?.is_admin && (
            <>
              <span className="opacity-20">•</span>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button className="hover:text-red-500 transition-colors">Delete Account</button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-[2.5rem] max-w-[85vw] p-8 border-none bg-white">
                  <AlertDialogHeader className="items-center text-center">
                    <AlertDialogTitle className="text-xl font-bold flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center">
                        <ShieldAlert className="w-8 h-8 text-red-500" />
                      </div>
                      Confirm Deletion
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-sm font-medium pt-2 text-gray-500">
                      This action cannot be undone. All your profile data will be permanently removed.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="flex-row gap-3 mt-6">
                    <AlertDialogCancel className="flex-1 h-14 rounded-full border-none bg-gray-100 font-bold uppercase tracking-widest text-[10px] text-gray-600">Cancel</AlertDialogCancel>
                    <AlertDialogAction 
                      className="flex-1 h-14 rounded-full bg-red-500 hover:bg-red-600 font-bold uppercase tracking-widest text-[10px] text-white"
                      onClick={handleDeleteAccount}
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
