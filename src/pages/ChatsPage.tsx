import React, { useEffect, useState, Suspense, useMemo, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useSupabaseAuth, useSupabase } from "@/src/hooks/useSupabase";
import { BottomNav } from "@/src/components/layout/BottomNav";
import { Avatar, AvatarFallback, AvatarImage } from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
import { useToast } from "@/src/hooks/useToast";
import { 
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/src/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/src/components/ui/alert-dialog";
import { 
  Send, 
  ChevronLeft, 
  ShoppingBag, 
  Gift as GiftIcon,
  Coins,
  Loader2,
  Ban,
  BadgeCheck
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/src/lib/utils";
import { useUserPresence } from "@/src/hooks/usePresence";

interface Message {
  id: string;
  text: string;
  sender_id: string;
  created_at: string;
}

interface ChatSummary {
  id: string;
  partner_id: string;
  partner_name: string;
  partner_photo: string;
  last_message: string;
  last_message_at: string;
  unread_count: number;
  deleted_at?: string;
}

interface UserProfile {
  id: string;
  name: string;
  photo_url: string;
  gender?: string;
  blocking?: string[];
  blocked_by?: string[];
  is_admin?: boolean;
  is_verified?: boolean;
}

const GIFTS = [
  { id: 'heart', name: 'Heart', price: 150, icon: '❤️' },
  { id: 'rose', name: 'Rose', price: 250, icon: '🌹' },
  { id: 'butterfly', name: 'Butterfly', price: 500, icon: '🦋' },
  { id: 'perfume', name: 'Perfume', price: 1000, icon: '🧴' },
  { id: 'teddy', name: 'Teddy', price: 2000, icon: '🧸' },
  { id: 'motor', name: 'Harley', price: 3000, icon: '🏍️' },
  { id: 'car', name: 'Sports Car', price: 5000, icon: '🏎️' },
  { id: 'diamond', name: 'Diamond', price: 25000, icon: '💎' },
];

interface ChatListItemProps {
  summary: ChatSummary;
  onClick: () => void;
  onDelete: () => void;
}

const ChatListItem: React.FC<ChatListItemProps> = ({ summary, onClick, onDelete }) => {
  const presence = useUserPresence(summary.partner_id);
  const lastAt = new Date(summary.last_message_at || Date.now());
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleTouchStart = () => {
    timerRef.current = setTimeout(() => {
      onDelete();
    }, 800);
  };

  const handleTouchEnd = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  return (
    <div 
      className="flex items-center gap-3 p-4 hover:bg-gray-50 cursor-pointer transition-all active:scale-[0.98] border-b border-gray-50 select-none min-h-[80px]"
      onClick={onClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onContextMenu={(e) => {
        e.preventDefault();
        onDelete();
      }}
    >
      <div className="relative">
        <Avatar className="w-14 h-14 rounded-full border-none shadow-sm">
          <AvatarImage src={summary.partner_photo || ""} className="object-cover" />
          <AvatarFallback className="bg-[#00A2FF] text-white font-semibold text-sm">{summary.partner_name?.[0] || '?'}</AvatarFallback>
        </Avatar>
        {presence?.state === 'online' && <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-center mb-0.5">
          <h4 className="font-semibold text-sm text-black truncate max-w-[70%]">{summary.partner_name || "Unknown"}</h4>
          <span className="text-[10px] text-gray-400 font-medium">{format(lastAt, "HH:mm")}</span>
        </div>
        <div className="flex justify-between items-center">
          <p className={cn("text-xs truncate flex-1 pr-2", summary.unread_count > 0 ? "text-black font-semibold" : "text-gray-500 font-medium")}>
            {summary.last_message || "Start talking..."}
          </p>
          {summary.unread_count > 0 && <div className="bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">{summary.unread_count}</div>}
        </div>
      </div>
    </div>
  );
}

function ChatsContent() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const startWithId = searchParams.get("startWith");
  const { user: currentUser, loading: authLoading } = useSupabaseAuth();
  const supabase = useSupabase();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const partnerPresence = useUserPresence(startWithId || undefined);
  
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [partnerProfile, setPartnerProfile] = useState<UserProfile | null>(null);
  const [chatId, setChatId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [userBalances, setUserBalances] = useState({ coins: 0, diamonds: 0 });
  const [chatSummaries, setChatSummaries] = useState<ChatSummary[]>([]);
  const [summariesLoading, setSummariesLoading] = useState(true);
  const [isGiftDrawerOpen, setIsGiftDrawerOpen] = useState(false);
  const [selectedGift, setSelectedGift] = useState<any>(null);
  const [chatToDelete, setChatToDelete] = useState<ChatSummary | null>(null);
  const [activeDeletedAt, setActiveDeletedAt] = useState<string | null>(null);
  const [metadataLoading, setMetadataLoading] = useState(true);

  // Fetch Current User & Partner Profiles
  useEffect(() => {
    if (currentUser) {
      supabase
        .from("profiles")
        .select("*")
        .eq("id", currentUser.id)
        .single()
        .then(({ data }) => setCurrentUserProfile(data));
    }
    if (startWithId) {
      supabase
        .from("profiles")
        .select("*")
        .eq("id", startWithId)
        .single()
        .then(({ data }) => setPartnerProfile(data));
    }
  }, [currentUser, startWithId, supabase]);

  // Fetch Balances
  useEffect(() => {
    if (currentUser) {
      const channel = supabase
        .channel(`balances:${currentUser.id}`)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "balances", filter: `id=eq.${currentUser.id}` }, (payload) => {
          setUserBalances({ coins: payload.new.coins, diamonds: payload.new.diamonds });
        })
        .subscribe();

      supabase
        .from("balances")
        .select("*")
        .eq("id", currentUser.id)
        .single()
        .then(({ data }) => {
          if (data) setUserBalances({ coins: data.coins, diamonds: data.diamonds });
        });

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [currentUser, supabase]);

  const isBlocked = useMemo(() => {
    if (!startWithId || !currentUserProfile || !partnerProfile) return false;
    const blockedByMe = currentUserProfile.blocking?.includes(startWithId);
    const blockedByThem = partnerProfile.blocking?.includes(currentUser?.id || "");
    return blockedByMe || blockedByThem;
  }, [currentUserProfile, partnerProfile, startWithId, currentUser?.id]);

  // Fetch Chat Summaries
  useEffect(() => {
    if (!currentUser) return;
    
    const fetchSummaries = async () => {
      const { data, error } = await supabase
        .from("chats")
        .select(`
          *,
          user1:user1_id(id, name, photo_url),
          user2:user2_id(id, name, photo_url)
        `)
        .or(`user1_id.eq.${currentUser.id},user2_id.eq.${currentUser.id}`)
        .order("last_message_at", { ascending: false });

      if (data) {
        const list = data.map((chat: any) => {
          const isUser1 = chat.user1_id === currentUser.id;
          const partner = isUser1 ? chat.user2 : chat.user1;
          const deletedAt = isUser1 ? chat.user1_deleted_at : chat.user2_deleted_at;
          const unreadCount = isUser1 ? chat.user1_unread_count : chat.user2_unread_count;
          
          return {
            id: chat.id,
            partner_id: partner.id,
            partner_name: partner.name,
            partner_photo: partner.photo_url,
            last_message: chat.last_message,
            last_message_at: chat.last_message_at,
            unread_count: unreadCount,
            deleted_at: deletedAt
          };
        }).filter(s => !!s.last_message);
        setChatSummaries(list);
      }
      setSummariesLoading(false);
    };

    fetchSummaries();

    const channel = supabase
      .channel("chats_changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "chats" }, () => {
        fetchSummaries();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser, supabase]);

  // Fetch Chat ID & Messages for Active Chat
  useEffect(() => {
    if (!currentUser || !startWithId) {
      setChatId(null);
      return;
    }

    const fetchChat = async () => {
      const ids = [currentUser.id, startWithId].sort();
      const { data, error } = await supabase
        .from("chats")
        .select("*")
        .eq("user1_id", ids[0])
        .eq("user2_id", ids[1])
        .single();

      if (data) {
        setChatId(data.id);
        const isUser1 = data.user1_id === currentUser.id;
        const deletedAt = isUser1 ? data.user1_deleted_at : data.user2_deleted_at;
        setActiveDeletedAt(deletedAt);
        
        // Reset unread count
        const updateField = isUser1 ? "user1_unread_count" : "user2_unread_count";
        await supabase.from("chats").update({ [updateField]: 0 }).eq("id", data.id);
      } else {
        // Create chat if doesn't exist
        const { data: newChat } = await supabase
          .from("chats")
          .insert({ user1_id: ids[0], user2_id: ids[1] })
          .select()
          .single();
        if (newChat) {
          setChatId(newChat.id);
          setActiveDeletedAt(null);
        }
      }
      setMetadataLoading(false);
    };

    fetchChat();
  }, [currentUser, startWithId, supabase]);

  // Messenger Realtime
  useEffect(() => {
    if (!chatId || metadataLoading) return;

    const fetchMessages = async () => {
      let q = supabase
        .from("messages")
        .select("*")
        .eq("chat_id", chatId)
        .order("created_at", { ascending: false })
        .limit(30);

      if (activeDeletedAt) {
        q = q.gt("created_at", activeDeletedAt);
      }

      const { data } = await q;
      if (data) setMessages(data);
    };

    fetchMessages();

    const channel = supabase
      .channel(`chat:${chatId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `chat_id=eq.${chatId}` }, (payload) => {
        setMessages((prev) => [payload.new as Message, ...prev]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatId, activeDeletedAt, metadataLoading, supabase]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || !chatId || !currentUser || !partnerProfile || isBlocked) return;
    
    const sentText = text.trim();
    setNewMessage(""); 
    
    // Male user coin deduction logic
    if (currentUserProfile?.gender === 'male' && !currentUserProfile?.is_admin) {
      if (userBalances.coins < 15) {
        toast({ variant: "destructive", title: "Insufficient Coins" });
        return;
      }
      
      const { error: deductionError } = await supabase.rpc('increment_balance', { 
        user_id: currentUser.id, 
        coin_change: -15,
        diamond_change: 0
      });
      
      if (deductionError) return;

      await supabase.from("coin_history").insert({
        user_id: currentUser.id,
        amount: -15,
        type: 'chat',
        description: `Chat with ${partnerProfile.name}`,
      });
    }

    const { data: msg, error: msgError } = await supabase
      .from("messages")
      .insert({ chat_id: chatId, sender_id: currentUser.id, text: sentText })
      .select()
      .single();

    if (msgError) return;

    // Update Chat Summary
    const isUser1 = chatId.includes(currentUser.id) && chatId.indexOf(currentUser.id) < chatId.indexOf(partnerProfile.id); 
    // Re-calculating roles for update
    const { data: currentChat } = await supabase.from("chats").select("*").eq("id", chatId).single();
    if (!currentChat) return;

    const amIUser1 = currentChat.user1_id === currentUser.id;
    const unreadField = amIUser1 ? "user2_unread_count" : "user1_unread_count";

    await supabase.from("chats").update({
      last_message: sentText,
      last_message_at: new Date().toISOString(),
      [unreadField]: currentChat[unreadField] + 1
    }).eq("id", chatId);
  };

  const handleSendGift = async (gift: any) => {
    if (!currentUser || !partnerProfile || !chatId || isBlocked) return;
    if (userBalances.coins < gift.price) { toast({ variant: "destructive", title: "Insufficient Coins" }); return; }
    
    try {
      // Deduct coins from sender
      const { error: deductionError } = await supabase.rpc('increment_balance', { 
        user_id: currentUser.id, 
        coin_change: -gift.price,
        diamond_change: 0
      });
      
      if (deductionError) throw deductionError;

      await supabase.from("coin_history").insert({
        user_id: currentUser.id,
        amount: -gift.price,
        type: 'gift',
        description: `Sent ${gift.name} to ${partnerProfile.name}`,
      });

      // Add diamonds to receiver (50% value)
      const reward = Math.floor(gift.price * 0.5);
      await supabase.rpc('increment_balance', { 
        user_id: partnerProfile.id, 
        coin_change: 0,
        diamond_change: reward
      });
      
      await supabase.from("diamond_history").insert({
        user_id: partnerProfile.id,
        amount: reward,
        type: 'gift',
        description: `Received ${gift.name} from ${currentUserProfile?.name}`,
      });

      const text = `Sent a gift: ${gift.icon} ${gift.name}`;
      await handleSendMessage(text);
      setIsGiftDrawerOpen(false);
      setSelectedGift(null);
    } catch (err) { toast({ variant: "destructive", title: "Gift Error" }); }
  };

  const handleDeleteChat = async () => {
    if (!currentUser || !chatToDelete) return;
    try {
      const now = new Date().toISOString();
      const { data: chat } = await supabase.from("chats").select("*").eq("id", chatToDelete.id).single();
      if (!chat) return;

      const isUser1 = chat.user1_id === currentUser.id;
      const updateField = isUser1 ? "user1_deleted_at" : "user2_deleted_at";
      const unreadField = isUser1 ? "user1_unread_count" : "user2_unread_count";

      await supabase.from("chats").update({
        [updateField]: now,
        [unreadField]: 0
      }).eq("id", chatToDelete.id);

      if (chatId === chatToDelete.id) setActiveDeletedAt(now);
      toast({ title: "Conversation removed" });
    } catch (err) {
      toast({ variant: "destructive", title: "Delete Error" });
    } finally {
      setChatToDelete(null);
    }
  };

  if (authLoading && chatSummaries.length === 0) {
    return <div className="flex-1 flex items-center justify-center h-screen bg-white"><Loader2 className="animate-spin text-[#00A2FF]" /></div>;
  }

  if (!currentUser && !authLoading) {
    navigate("/", { replace: true });
    return null;
  }

  if (!startWithId) {
    return (
      <div className="flex-1 flex flex-col bg-white min-h-screen pb-20 select-none overflow-y-auto no-scrollbar">
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md px-4 pt-8 pb-3 flex items-center justify-between border-b">
          <h1 className="text-2xl font-bold text-[#00A2FF] tracking-tight">Chat</h1>
        </header>
        <main className="flex-1">
          {summariesLoading && chatSummaries.length === 0 ? (
            <div className="flex items-center justify-center py-20 opacity-20"><Loader2 className="animate-spin" /></div>
          ) : chatSummaries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 px-12 text-center opacity-40">
              <ShoppingBag className="w-16 h-16 mb-4" />
              <p className="font-semibold text-black">No chats yet...</p>
            </div>
          ) : chatSummaries.map((summary: ChatSummary) => (
            <ChatListItem 
              key={summary.id} 
              summary={summary} 
              onClick={() => { navigate(`/chats?startWith=${summary.partner_id}`); }}
              onDelete={() => { setChatToDelete(summary); }}
            />
          ))}
        </main>
        
        <BottomNav />

        <AlertDialog open={!!chatToDelete} onOpenChange={(open) => !open && setChatToDelete(null)}>
          <AlertDialogContent className="rounded-3xl max-w-[85vw] p-8 border-none select-none">
            <AlertDialogHeader className="items-center text-center">
              <AlertDialogTitle className="text-xl font-bold">Delete Chat?</AlertDialogTitle>
              <AlertDialogDescription className="sr-only">Confirm deletion.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row gap-2 mt-6">
              <AlertDialogCancel className="flex-1 h-12 rounded-full border-none bg-gray-100 font-bold uppercase tracking-widest text-[10px]">Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteChat} className="flex-1 h-12 rounded-full bg-red-500 hover:bg-red-600 font-bold uppercase tracking-widest text-[10px]">Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[100dvh] bg-white overflow-hidden relative select-none">
      <header className="shrink-0 h-16 bg-white px-4 flex items-center justify-between border-b shadow-sm z-[100] sticky top-0">
        <Button variant="ghost" size="sm" onClick={() => navigate("/chats")} className="text-[#00A2FF]"><ChevronLeft className="w-6 h-6" /></Button>
        <div className="flex flex-col items-center flex-1 mx-2">
          <div className="flex items-center justify-center gap-1 max-w-full">
            <h3 className="font-semibold text-sm text-black truncate">{partnerProfile?.name || '...'}</h3>
            {partnerProfile?.is_verified && <BadgeCheck className="w-3.5 h-3.5 text-[#00A2FF] fill-white shrink-0" />}
          </div>
          {partnerPresence?.state === 'online' && <span className="text-[9px] font-bold text-green-500 uppercase">Online</span>}
        </div>
        <Avatar className="w-8 h-8 cursor-pointer" onClick={() => navigate(`/users/${startWithId}`)}>
          <AvatarImage src={partnerProfile?.photo_url || ""} />
          <AvatarFallback>{partnerProfile?.name?.[0] || "?"}</AvatarFallback>
        </Avatar>
      </header>

      <main className="flex-1 overflow-y-auto no-scrollbar flex flex-col-reverse p-4">
        <div className="flex flex-col-reverse space-y-4 space-y-reverse">
          <div ref={messagesEndRef} />
          {metadataLoading ? (
            <div className="flex items-center justify-center py-10 opacity-10"><Loader2 className="animate-spin" /></div>
          ) : messages.map((msg) => (
            <div key={msg.id} className={cn("flex items-end gap-2", msg.sender_id === currentUser?.id ? 'flex-row-reverse' : 'flex-row')}>
              <div className={cn("max-w-[75%] p-3.5 text-xs font-medium rounded-[1.2rem]", msg.sender_id === currentUser?.id ? 'bg-[#00A2FF] text-white rounded-br-none' : 'bg-gray-100 text-black rounded-bl-none')}>
                {msg.text}
              </div>
            </div>
          ))}
        </div>
      </main>

      <footer className="shrink-0 bg-white border-t p-4 flex items-center gap-3 z-50">
        {isBlocked ? (
          <div className="flex-1 py-3 px-6 bg-red-50 text-red-500 rounded-full text-center flex items-center justify-center gap-2">
            <Ban className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-widest">User Unavailable</span>
          </div>
        ) : (
          <>
            <Button variant="ghost" size="icon" onClick={() => setIsGiftDrawerOpen(true)} className="text-[#00A2FF]"><GiftIcon className="w-6 h-6" /></Button>
            <div className="flex-1 bg-gray-100 rounded-full h-11 px-5 flex items-center">
              <input 
                placeholder="Type..." 
                className="bg-transparent flex-1 outline-none text-sm" 
                value={newMessage} 
                onChange={(e) => setNewMessage(e.target.value)} 
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(newMessage)} 
              />
            </div>
            <Button variant="ghost" onClick={() => handleSendMessage(newMessage)}><Send className="w-6 h-6 text-[#00A2FF]" /></Button>
          </>
        )}
      </footer>

      <Dialog open={isGiftDrawerOpen} onOpenChange={(open) => { setIsGiftDrawerOpen(open); if(!open) setSelectedGift(null); }}>
        <DialogContent className="bg-[#1A1C21] text-white rounded-t-[2.5rem] bottom-0 top-auto translate-y-0 max-w-md mx-auto p-8 pb-10 border-none [&>button]:hidden select-none z-[200]">
          <DialogTitle className="sr-only">Send a Gift</DialogTitle>
          <div className="flex justify-between items-center mb-6 px-2">
            <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full">
              <Coins className="w-4 h-4 text-yellow-500" />
              <span className="text-xs font-bold">{userBalances.coins}</span>
            </div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Select a Gift</p>
          </div>
          
          <div className="grid grid-cols-4 gap-y-6 gap-x-2 mb-8">
            {GIFTS.map(gift => (
              <div 
                key={gift.id} 
                onClick={() => setSelectedGift(gift)} 
                className={cn(
                  "flex flex-col items-center gap-2 p-2 rounded-2xl transition-all active:scale-95 cursor-pointer border-2",
                  selectedGift?.id === gift.id ? "border-[#00A2FF] bg-[#00A2FF]/10" : "border-transparent"
                )}
              >
                <span className="text-3xl">{gift.icon}</span>
                <span className="text-[10px] font-bold text-gray-300">{gift.price}</span>
              </div>
            ))}
          </div>

          <Button 
            disabled={!selectedGift}
            onClick={() => handleSendGift(selectedGift)}
            className="w-full h-14 rounded-2xl bg-[#00A2FF] hover:bg-[#0081CC] text-white font-black uppercase tracking-widest shadow-lg shadow-blue-900/20 active:scale-95 transition-all"
          >
            {selectedGift ? `Send ${selectedGift.name}` : 'Select a Gift'}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ChatsPage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-white h-screen"><Loader2 className="animate-spin text-[#00A2FF]" /></div>}>
      <ChatsContent />
    </Suspense>
  );
}
