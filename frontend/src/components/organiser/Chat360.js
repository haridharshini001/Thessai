import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { 
  Search, Send, ArrowLeft, MessageSquare, 
  Circle, Phone, UserCheck, ShieldAlert 
} from "lucide-react";
import { organiserApi } from "@/services/organiserApi";
import { toast } from "sonner";

export default function Chat360() {
  const location = useLocation();
  const messagesEndRef = useRef(null);

  const [threads, setThreads] = useState([]);
  const [selectedThreadId, setSelectedThreadId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileView, setMobileView] = useState("list"); // "list" or "chat"
  const [loading, setLoading] = useState(true);

  // Load chat threads initially
  const loadThreads = async (focusId = null) => {
    try {
      const data = await organiserApi.getChatThreads();
      setThreads(data);
      setLoading(false);

      // Handle focusing a thread
      if (focusId) {
        setSelectedThreadId(focusId);
        setMobileView("chat");
        clearUnread(focusId, data);
      } else if (data.length > 0 && !selectedThreadId) {
        setSelectedThreadId(data[0].id);
        clearUnread(data[0].id, data);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load conversation threads.");
    }
  };

  useEffect(() => {
    // Check if redirecting from another page with a selected thread state
    const routeFocusedId = location.state?.selectedThreadId;
    loadThreads(routeFocusedId);

    // Dynamic polling of new messages
    const pollInterval = setInterval(() => {
      // Don't focus any thread on poll if one is already open
      const currentFocusedId = selectedThreadId;
      organiserApi.getChatThreads().then(data => {
        setThreads(data);
        if (currentFocusedId) {
          const activeThread = data.find(t => t.id === currentFocusedId);
          if (activeThread) {
            setMessages(activeThread.messages);
          }
        }
      });
    }, 4000);

    return () => clearInterval(pollInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, selectedThreadId]);

  // Scroll to bottom when new messages arrive (FIXED TO NOT SCROLL MAIN WINDOW)
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ 
        behavior: "smooth", 
        block: "nearest", 
        inline: "nearest" 
      });
    }
  }, [messages]);

  // Load message list for active thread
  useEffect(() => {
    if (selectedThreadId) {
      const activeThread = threads.find(t => t.id === selectedThreadId);
      if (activeThread) {
        setMessages(activeThread.messages);
      }
    }
  }, [selectedThreadId, threads]);

  const clearUnread = (threadId, currentThreads) => {
    // Clear unread indicator on thread selection
    const threadIndex = currentThreads.findIndex(t => t.id === threadId);
    if (threadIndex !== -1 && currentThreads[threadIndex].unreadCount > 0) {
      currentThreads[threadIndex].unreadCount = 0;
      // Mutate simulated db state
      if (typeof window !== "undefined") {
        const saved = localStorage.getItem("theesai_organiser_chatThreads");
        if (saved) {
          const list = JSON.parse(saved);
          const i = list.findIndex(l => l.id === threadId);
          if (i !== -1) {
            list[i].unreadCount = 0;
            localStorage.setItem("theesai_organiser_chatThreads", JSON.stringify(list));
          }
        }
      }
      setThreads([...currentThreads]);
    }
  };

  const handleSelectThread = (id) => {
    setSelectedThreadId(id);
    setMobileView("chat");
    clearUnread(id, threads);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedThreadId) return;

    const textToSend = inputText;
    setInputText("");

    try {
      const sent = await organiserApi.sendMessage(selectedThreadId, textToSend);
      // Append sent message to active feed state instantly
      setMessages((prev) => [...prev, sent]);

      // Update thread lastMessage parameter
      setThreads((prevThreads) => 
        prevThreads.map((t) => 
          t.id === selectedThreadId 
            ? { ...t, lastMessage: textToSend, lastMessageTime: sent.timestamp } 
            : t
        )
      );
    } catch (err) {
      toast.error("Failed to send message.");
    }
  };

  // Filter threads by search query
  const filteredThreads = threads.filter(t => 
    t.travellerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedThread = threads.find(t => t.id === selectedThreadId);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-3 border-[#7C3AED] border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-blue-200/20 rounded-3xl overflow-hidden shadow-md flex-1 min-h-[600px] flex relative">
      
      {/* 1. LEFT PANEL: Search and conversations thread list */}
      <div className={`w-full md:w-80 h-full border-r border-blue-200/20 flex flex-col flex-shrink-0 bg-blue-50/10 ${
        mobileView === "chat" ? "hidden md:flex" : "flex"
      }`}>
        
        {/* Search Header */}
        <div className="p-4 border-b border-blue-200/10">
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#17213D]/50">
              <Search className="h-4.5 w-4.5" />
            </span>
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-blue-50/50 border border-blue-200/10 rounded-xl py-2 pl-9 pr-4 text-xs text-[#17213D] focus:outline-none transition-all placeholder-[#17213D]/45 font-medium"
            />
          </div>
        </div>

        {/* Thread list scroll viewport */}
        <div className="flex-1 overflow-y-auto divide-y divide-blue-200/10 p-2 space-y-1">
          {filteredThreads.map((thread) => {
            const isSelected = thread.id === selectedThreadId;
            return (
              <div
                key={thread.id}
                onClick={() => handleSelectThread(thread.id)}
                className={`flex items-start gap-3 p-3.5 rounded-2xl cursor-pointer transition-all duration-200 text-left ${
                  isSelected
                    ? "bg-[#7C3AED]/10 text-accent pl-4 border-l-4 border-[#7C3AED] shadow-inner"
                    : "hover:bg-blue-50/50 text-[#17213D]"
                }`}
              >
                {/* User Avatar with Online status dot */}
                <div className="relative flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-blue-100/55 text-[#17213D] flex items-center justify-center font-bold text-xs font-outfit border border-blue-200/20">
                    {thread.avatar}
                  </div>
                  {thread.online && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-card" />
                  )}
                </div>

                {/* Body Meta preview */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-[#17213D] truncate">
                      {thread.travellerName}
                    </h4>
                    <span className="text-[9px] text-[#17213D]/60 font-medium">
                      {thread.lastMessageTime}
                    </span>
                  </div>
                  
                  <p className="text-[10px] text-[#17213D]/65 truncate mt-1 leading-normal">
                    {thread.lastMessage}
                  </p>
                </div>

                {/* Unread badge count */}
                {thread.unreadCount > 0 && (
                  <span className="flex-shrink-0 h-5 w-5 bg-[#2563EB] text-white font-bold text-[9px] rounded-full flex items-center justify-center">
                    {thread.unreadCount}
                  </span>
                )}

              </div>
            );
          })}

          {filteredThreads.length === 0 && (
            <div className="text-center py-12 text-[#17213D]/50 text-xs">
              No threads match search.
            </div>
          )}
        </div>
      </div>

      {/* 2. MAIN CONVERSATION PANEL */}
      <div className={`flex-1 h-full flex flex-col bg-blue-50/10 ${
        mobileView === "list" ? "hidden md:flex" : "flex"
      }`}>
        
        {selectedThread ? (
          <>
            {/* Conversation Header */}
            <div className="px-6 py-4 border-b border-blue-200/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                
                {/* Mobile back trigger */}
                <button
                  onClick={() => setMobileView("list")}
                  className="md:hidden p-1.5 rounded-lg text-[#17213D]/60 hover:text-[#17213D] hover:bg-blue-100/40 transition-colors"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                <div className="relative">
                  <div className="h-10 w-10 rounded-full bg-blue-100/50 text-[#17213D] border border-blue-200/20 flex items-center justify-center font-bold text-xs font-outfit">
                    {selectedThread.avatar}
                  </div>
                  {selectedThread.online && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-card" />
                  )}
                </div>

                <div className="text-left">
                  <h4 className="text-sm font-bold text-[#17213D] leading-tight">
                    {selectedThread.travellerName}
                  </h4>
                  <div className="text-[10px] text-[#17213D]/60 flex items-center gap-1.5 mt-0.5 font-dm-sans">
                    <Circle className={`h-2 w-2 fill-current ${selectedThread.online ? "text-emerald-500" : "text-[#17213D]/40"}`} />
                    <span>{selectedThread.online ? "Online & Active" : "Offline"}</span>
                  </div>
                </div>
              </div>

              {/* Status information shortcut */}
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-[10px] font-bold bg-blue-50/50 text-[#17213D]/70 px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1 border border-blue-200/10">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Verified Identity</span>
                </span>
              </div>
            </div>

            {/* Message list viewport */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((msg) => {
                const isOrganiser = msg.sender === "organiser";
                return (
                  <div 
                    key={msg.id} 
                    className={`flex ${isOrganiser ? "justify-end" : "justify-start"} animate-fade-in`}
                  >
                    <div className={`max-w-[70%] space-y-1`}>
                      {/* Bubble box wrapper */}
                      <div className={`px-4.5 py-3 rounded-2xl text-xs leading-relaxed text-left ${
                        isOrganiser
                          ? "bg-[#7C3AED] text-white rounded-tr-none font-semibold shadow-sm"
                          : "bg-white text-[#17213D] rounded-tl-none border border-blue-200/30 shadow-sm"
                      }`}>
                        {msg.text}
                      </div>
                      
                      {/* Timestamp */}
                      <span className={`text-[9px] text-[#17213D]/50 block ${isOrganiser ? "text-right" : "text-left"}`}>
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                );
              })}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Floating Send control footer */}
            <form 
              onSubmit={handleSendMessage}
              className="p-4 border-t border-blue-200/10 bg-blue-100/10 flex gap-3"
            >
              <input
                type="text"
                placeholder="Type your message..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-1 bg-white border border-blue-200/20 focus:ring-1 focus:ring-[#2563EB] rounded-xl py-3 px-4 text-xs text-[#17213D] focus:outline-none transition-all placeholder-[#17213D]/40 font-medium shadow-inner"
              />
              <button
                type="submit"
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white p-3.5 rounded-xl shadow-md shadow-[#2563EB]/15 active:scale-[0.96] transition-transform duration-100 flex items-center justify-center border-none"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center py-12 px-6 text-center">
            <MessageSquare className="h-10 w-10 text-accent/60 mb-2" strokeWidth={1.5} />
            <p className="text-sm font-bold text-[#17213D]">No Thread Selected</p>
            <p className="text-xs text-[#17213D]/65 mt-1">Select a conversation thread from the left menu to start messaging.</p>
          </div>
        )}

      </div>
      
    </div>
  );
}