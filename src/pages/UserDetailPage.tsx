import React, { useMemo, useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSupabase, useSupabaseAuth } from "@/src/hooks/useSupabase";
import { Button } from "@/src/components/ui/button";
import { 
  ChevronLeft, 
  MessageSquare, 
  MoreHorizontal, 
  BadgeCheck,
  Ban,
  Flag,
  X,
  GraduationCap,
  Heart,
  Globe,
  Copy,
  Check,
  LayoutGrid,
  Loader2
} from "lucide-react";
import { cn } from "@/src/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import { useToast } from "@/src/hooks/useToast";

interface UserProfile {
  id: string;
  name: string;
  photo_url: string;
  additional_photos?: string[];
  country: string;
  gender: string;
  dob: string;
  interests?: string;
  match_flow_id?: string;
  is_verified?: boolean;
  blocking?: string[];
  blocked_by?: string[];
  education_level?: string;
  looking_for?: string;
}

export default function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const supabase = useSupabase();
  const { user: currentUser } = useSupabaseAuth();
  const { toast } = useToast();

  const [isPhotoOpen, setIsPhotoOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      setLoading(true);
      supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single()
        .then(({ data, error }) => {
          if (data) {
            setProfile(data);
          }
          setLoading(false);
        });
    }
  }, [userId, supabase]);

  const calculateAge = (dob: string) => {
    if (!dob) return 21;
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  const handleCopyId = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (profile?.match_flow_id) {
      navigator.clipboard.writeText(profile.match_flow_id);
      setCopied(true);
      toast({ title: "ID Copied" });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleBlock = async () => {
    if (!currentUser || !profile) return;
    
    try {
      // Add profile.id to current user's blocking list
      const { data: myProfile } = await supabase
        .from("profiles")
        .select("blocking")
        .eq("id", currentUser.id)
        .single();
      
      const currentBlocking = myProfile?.blocking || [];
      if (!currentBlocking.includes(profile.id)) {
        await supabase
          .from("profiles")
          .update({ blocking: [...currentBlocking, profile.id] })
          .eq("id", currentUser.id);
      }

      // Add currentUser.id to target user's blocked_by list
      const { data: targetProfile } = await supabase
        .from("profiles")
        .select("blocked_by")
        .eq("id", profile.id)
        .single();
      
      const currentBlockedBy = targetProfile?.blocked_by || [];
      if (!currentBlockedBy.includes(currentUser.id)) {
        await supabase
          .from("profiles")
          .update({ blocked_by: [...currentBlockedBy, currentUser.id] })
          .eq("id", profile.id);
      }

      toast({ title: "User Blocked" });
      navigate("/home");
    } catch (err) {
      console.error(err);
      toast({ variant: "destructive", title: "Error", description: "Failed to block user." });
    }
  };

  const handleReport = () => {
    toast({ title: "Report Submitted", description: "We will review this profile for any violations." });
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-white">
      <Loader2 className="w-8 h-8 animate-spin text-[#00A2FF]" />
    </div>
  );

  if (!profile) return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white p-8 text-center space-y-4">
      <div className="bg-gray-100 p-6 rounded-full">
        <Ban className="w-10 h-10 text-gray-400" />
      </div>
      <h2 className="text-xl font-bold text-black">Profile Not Found</h2>
      <Button onClick={() => navigate(-1)} variant="outline" className="rounded-full">Go Back</Button>
    </div>
  );

  const age = calculateAge(profile.dob);
  const allPhotos = [profile.photo_url, ...(profile.additional_photos || [])];

  return (
    <div className="flex-1 bg-white flex flex-col min-h-screen pb-40 select-none">
      <div className="relative h-[65vh] w-full cursor-pointer" onClick={() => { setSelectedPhoto(profile.photo_url); setIsPhotoOpen(true); }}>
        <img 
          src={profile.photo_url} 
          alt={profile.name} 
          className="w-full h-full object-cover" 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        
        <div className="absolute top-12 inset-x-0 px-6 flex justify-between items-center z-20" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full bg-black/30 backdrop-blur-xl text-white w-10 h-10 border border-white/10 shadow-lg">
            <ChevronLeft className="w-6 h-6" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full bg-black/30 backdrop-blur-xl text-white w-10 h-10 border border-white/10 shadow-lg">
                <MoreHorizontal className="w-6 h-6" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-2xl min-w-[140px] p-2 border-none shadow-2xl">
              <DropdownMenuItem onClick={handleBlock} className="rounded-xl h-11 text-red-500 font-bold gap-2 focus:bg-red-50 focus:text-red-600 transition-colors">
                <Ban className="w-4 h-4" /> Block User
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleReport} className="rounded-xl h-11 font-bold gap-2 focus:bg-gray-50 transition-colors">
                <Flag className="w-4 h-4" /> Report
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="relative z-10 bg-white px-8 pt-8 space-y-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold text-black tracking-tight leading-none">{profile.name}</h1>
            {profile.is_verified && <BadgeCheck className="w-6 h-6 text-[#00A2FF] fill-white" />}
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-[#006400] text-white px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest shadow-sm">
              {profile.gender === 'female' ? '♀' : '♂'} {age}
            </span>
            <button 
              onClick={handleCopyId}
              className="bg-blue-50 text-[#00A2FF] px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest border border-blue-100 flex items-center gap-2 active:scale-95 transition-all shadow-sm"
            >
              ID: {profile.match_flow_id || "---"}
              {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {allPhotos.length > 1 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-gray-400">
              <LayoutGrid className="w-3 h-3" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Gallery</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {allPhotos.map((url, i) => (
                <div 
                  key={i} 
                  className="relative aspect-square rounded-xl overflow-hidden cursor-pointer active:scale-95 transition-all border border-gray-100"
                  onClick={() => { setSelectedPhoto(url); setIsPhotoOpen(true); }}
                >
                  <img src={url} alt={`Photo ${i}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </section>
        )}

        {profile.interests && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-gray-400">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em]">About Me</span>
            </div>
            <p className="text-sm font-medium text-gray-600 leading-relaxed italic border-l-4 border-blue-100 pl-4 py-1">
              "{profile.interests}"
            </p>
          </section>
        )}

        <div className="grid grid-cols-1 gap-4 pt-4">
          <DetailItem icon={Globe} label="From" value={profile.country || "Not specified"} />
          <DetailItem icon={GraduationCap} label="Education" value={profile.education_level || "Not specified"} />
          <DetailItem icon={Heart} label="Looking For" value={profile.looking_for || "Not specified"} />
        </div>
      </div>

      {isPhotoOpen && selectedPhoto && (
        <div 
          className="fixed inset-0 z-[100] bg-black flex items-center justify-center animate-in fade-in duration-300"
          onClick={() => setIsPhotoOpen(false)}
        >
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={(e) => { e.stopPropagation(); setIsPhotoOpen(false); }}
            className="absolute top-12 right-6 rounded-full bg-white/20 backdrop-blur-xl text-white w-14 h-14 z-[110] border border-white/20"
          >
            <X className="w-8 h-8 stroke-[3]" />
          </Button>
          <div className="relative w-full h-full p-4 flex items-center justify-center pointer-events-none">
            <img 
              src={selectedPhoto} 
              alt="Full screen" 
              className="max-w-full max-h-full object-contain pointer-events-auto"
            />
          </div>
        </div>
      )}

      <div className="fixed bottom-0 inset-x-0 p-6 bg-gradient-to-t from-white via-white/95 to-transparent z-50">
        <Button 
          className="w-full h-16 rounded-full bg-[#00A2FF] hover:bg-[#0081CC] text-white text-sm font-bold flex items-center justify-center gap-3 shadow-2xl uppercase tracking-widest active:scale-95 transition-all"
          onClick={() => navigate(`/chats?startWith=${profile.id}`)}
        >
          <MessageSquare className="w-5 h-5 fill-current" />
          Send Message
        </Button>
      </div>
    </div>
  );
}

function DetailItem({ icon: Icon, label, value }: { icon: any, label: string, value: string }) {
  return (
    <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-2xl border border-gray-100/50 shadow-sm">
      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
        <Icon className="w-5 h-5 text-[#00A2FF]" />
      </div>
      <div>
        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{label}</p>
        <p className="text-sm font-semibold text-black">{value}</p>
      </div>
    </div>
  );
}
