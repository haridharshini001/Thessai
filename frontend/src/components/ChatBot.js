import { useState, useRef, useEffect, useCallback } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Send, Bot, User, Loader2, Mic, MicOff, Volume2, VolumeX, X } from "lucide-react";
import { sendChat } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export function ChatBot() {
  const { currentUser } = useAuth();
  const userName = currentUser?.displayName || currentUser?.email?.split('@')[0];
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => `session_${Date.now()}`);

  // NLP State
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceError, setVoiceError] = useState(null);   // inline error, no alert popups
  const [interimText, setInterimText] = useState("");   // live preview while speaking

  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);                 // auto-stop after silence
  const SILENCE_TIMEOUT_MS = 3500;                      // 3.5s of silence = auto-send
  const CONFIDENCE_THRESHOLD = 0.45;                    // reject very low-confidence words

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Chrome TTS unlock ──────────────────────────────────────
  // Load voices immediately & on change
  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };

    // Remove the watchdog and primer from here; we will unlock
    // synchronously during the user's "Send" click instead to guarantee
    // the Autoplay policy respects it.
  }, []);

  const speakReadout = useCallback((text) => {
    if (!window.speechSynthesis || !voiceEnabled) return;

    window.speechSynthesis.cancel();

    // Give the cancel command a quick cycle to clear Chrome's internal queues 
    // before we queue the new long utterance, avoiding race conditions.
    setTimeout(() => {
      // ── Text cleanup ────────────────────────────────────────────────────────
      const cleanText = text
        .replace(/[*#_`]/g, '')           // strip markdown symbols
        .replace(/https?:\/\/\S+/g, '')   // skip URLs
        .replace(/\s{2,}/g, ' ')
        .trim();

      if (!cleanText) return;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      
      // Anti-GC hack
      window._currentUtterance = utterance;

      // ── Language Detection ────────────────────────────────────────────
      const detectLang = (t) => {
        if (/[\u0900-\u097F]/.test(t)) return 'hi-IN';
        if (/[\u0B80-\u0BFF]/.test(t)) return 'ta-IN';
        if (/[\u0C00-\u0C7F]/.test(t)) return 'te-IN';

        if (currentUser?.preferredLanguage === 'Hindi') return 'hi-IN';
        if (currentUser?.preferredLanguage === 'Tamil') return 'ta-IN';
        if (currentUser?.preferredLanguage === 'Telugu') return 'te-IN';

        return 'en-IN';
      };

      const langCode = detectLang(cleanText);
      utterance.lang = langCode;

      // ── Voice selection ────────────────────
      let voices = window.speechSynthesis.getVoices();
      const targetGender = currentUser?.voiceGender || 'Female';
      const isFemale = targetGender.toLowerCase() === 'female';

      let preferredVoice = voices.find(v => v.lang.startsWith(langCode) && v.name.toLowerCase().includes(isFemale ? 'female' : 'male'));
      
      // Fallbacks
      if (!preferredVoice) preferredVoice = voices.find(v => v.lang.startsWith(langCode));
      if (!preferredVoice) preferredVoice = voices.find(v => v.lang === "en-IN" && (v.name.toLowerCase().includes("female") || v.name.toLowerCase().includes("neerja")));
      if (!preferredVoice) preferredVoice = voices.find(v => v.lang.startsWith("en"));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
        utterance.lang = preferredVoice.lang;
      } else {
        utterance.lang = 'en-US'; 
      }

      utterance.rate = 0.95;   
      utterance.pitch = 1.0;    
      utterance.volume = 1.0;    

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = (e) => {
        console.error("TTS Error:", e);
        setIsSpeaking(false);
      };

      // Ensure it isn't paused internally by chrome before queueing
      if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
      }

      window.speechSynthesis.speak(utterance);
    }, 50);
  }, [voiceEnabled, currentUser]);

  const handleSendVoice = useCallback(async (transcript) => {
    if (!transcript.trim() || loading) return;

    // Primer: guarantee autoplay context passes through async boundary
    if (window.speechSynthesis) {
      let primer = new SpeechSynthesisUtterance(' ');
      primer.volume = 0;
      window.speechSynthesis.speak(primer);
    }

    setMessages((prev) => [...prev, { role: "user", content: transcript }]);
    setInput("");
    setLoading(true);
    try {
      const res = await sendChat(sessionId, transcript, currentUser?.email, userName);
      const outputText = res.data.response;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: outputText,
          suggestions: res.data.suggestions || []
        }
      ]);
      speakReadout(outputText);
    } catch {
      const errorMsg = "Sorry, I encountered an error. Please try again.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: errorMsg },
      ]);
      speakReadout(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [loading, sessionId, currentUser, userName, speakReadout]);

  // Use a ref to hold the latest callbacks to avoid stale closures in Speech API handlers
  const handleSendVoiceRef = useRef(handleSendVoice);
  const setInputRef = useRef(setInput);

  useEffect(() => {
    handleSendVoiceRef.current = handleSendVoice;
    setInputRef.current = setInput;
  }, [handleSendVoice, setInput]);

  // ─── Silence timer helpers ───────────────────────────────────────────────
  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const resetSilenceTimer = (transcript) => {
    clearSilenceTimer();
    silenceTimerRef.current = setTimeout(() => {
      // Auto-send whatever has been captured after silence
      if (transcript.trim()) {
        setInputRef.current(transcript.trim());
        handleSendVoiceRef.current(transcript.trim());
      }
      // Stop smoothly
      try { recognitionRef.current?.stop(); } catch (_) { }
    }, SILENCE_TIMEOUT_MS);
  };

  // ─── Pronunciation correction map ──────────────────────────────────────────
  // Fixes common mishears for Indian English + travel/navigation domain words.
  // Format: 'what engine hears' → 'what we want'
  const PRONUNCIATION_FIXES = {
    // ── Common Indian-English phonetic swaps ──────────────────────────────
    'rout': 'route',
    'rowt': 'route',
    'ruut': 'route',
    'root to': 'route to',
    'distants': 'distance',
    'wether': 'weather',
    'wather': 'weather',
    'whether': 'weather',     // "what's the whether" mishear
    'neer by': 'nearby',
    'near buy': 'nearby',
    'neerby': 'nearby',
    'petral': 'petrol',
    'petrol bunk': 'petrol station',
    'toll': 'toll',
    'tole': 'toll',
    'traffick': 'traffic',
    'trafic': 'traffic',
    'shortest rout': 'shortest route',
    'fasted route': 'fastest route',
    'fast route': 'fastest route',
    // ── Indian place name corrections ─────────────────────────────────────
    'bengalur': 'Bengaluru',
    'bangalore': 'Bengaluru',
    'bombay': 'Mumbai',
    'madras': 'Chennai',
    'calcutta': 'Kolkata',
    'poona': 'Pune',
    'puna': 'Pune',
    'kochi': 'Kochi',
    'cochin': 'Kochi',
    'thiruvananthapuram': 'Thiruvananthapuram',
    'trivandrum': 'Thiruvananthapuram',
    'hydrabad': 'Hyderabad',
    'hydarbad': 'Hyderabad',
    'dilli': 'Delhi',
    'new dilli': 'New Delhi',
    'jaipur': 'Jaipur',
    'jaipore': 'Jaipur',
    'udaipore': 'Udaipur',
    'udapur': 'Udaipur',
    'mysore': 'Mysuru',
    'maisor': 'Mysuru',
    'ooty': 'Ooty',
    'munnar': 'Munnar',
    'gowa': 'Goa',
    'kerela': 'Kerala',
    'karala': 'Kerala',
    // ── Intent / command words ────────────────────────────────────────────
    'show me way': 'show me the way',
    'how far is': 'how far is',
    'how to reach': 'how to reach',
    'best path': 'best route',
    'shortest path': 'shortest route',
    'navigate to': 'navigate to',
    'get direction': 'get directions',
    'get directions': 'get directions',
    'find hotel': 'find hotels',
    'find petrol': 'find petrol station',
    'what is weather': 'what is the weather',
    'tell me weather': 'tell me the weather',
    'book a cab': 'book a cab',
    'estimate fare': 'estimate fare',
  };

  // Applies the pronunciation map — word-boundary-aware, case-insensitive
  const applyPronunciationFixes = (text) => {
    let result = text;
    for (const [wrong, correct] of Object.entries(PRONUNCIATION_FIXES)) {
      // Use word boundary regex for whole-word matches
      const regex = new RegExp(`\\b${wrong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      result = result.replace(regex, correct);
    }
    return result;
  };

  // ─── Setup Web Speech API ─────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!('SpeechRecognition' in window) && !('webkitSpeechRecognition' in window)) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRecognition();

    // ── Core recognition settings ──────────────────────────────────────────
    rec.continuous = true;          // keep listening across pauses
    rec.interimResults = true;      // show live preview
    rec.maxAlternatives = 5;        // top-5 alternatives → better accent coverage

    const langMap = {
      "Hindi": "hi-IN",
      "Tamil": "ta-IN",
      "Telugu": "te-IN",
      "English": "en-IN"
    };
    rec.lang = langMap[currentUser?.preferredLanguage] || 'en-IN';

    // ── Grammar hints (Chrome only) ───────────────────────────────────────
    // Biases the engine toward travel/navigation vocabulary
    if ('SpeechGrammarList' in window || 'webkitSpeechGrammarList' in window) {
      const GrammarList = window.SpeechGrammarList || window.webkitSpeechGrammarList;
      const domainWords = [
        'route', 'routes', 'navigate', 'navigation', 'direction', 'directions',
        'distance', 'traffic', 'weather', 'nearby', 'hotel', 'petrol', 'toll',
        'fastest', 'shortest', 'best', 'cab', 'fare', 'estimate',
        'Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Kolkata', 'Hyderabad',
        'Pune', 'Kochi', 'Jaipur', 'Goa', 'Kerala', 'Ooty', 'Munnar',
        'Udaipur', 'Mysuru', 'Thiruvananthapuram',
      ];
      const grammar = `#JSGF V1.0; grammar domain; public <word> = ${domainWords.join(' | ')};`;
      const list = new GrammarList();
      list.addFromString(grammar, 1);
      rec.grammars = list;
    }

    let accumulatedFinal = '';      // running final transcript this session

    rec.onresult = (event) => {
      setVoiceError(null);
      let interim = '';
      let justFinalized = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const result = event.results[i];

        if (result.isFinal) {
          // ── Confidence filtering ─────────────────────────────────────
          // Pick the best alternative that meets the threshold
          let bestTranscript = '';
          let bestConfidence = 0;
          for (let alt = 0; alt < result.length; alt++) {
            const conf = result[alt].confidence;
            if (conf >= CONFIDENCE_THRESHOLD && conf > bestConfidence) {
              bestConfidence = conf;
              bestTranscript = result[alt].transcript;
            }
          }
          // Fallback: if nothing crossed the threshold, use the top result anyway
          // (browser may return 0 confidence on some platforms)
          if (!bestTranscript) {
            bestTranscript = result[0].transcript;
          }

          // ── Noise / filler filtering ─────────────────────────────────
          const noisy = bestTranscript
            .replace(/\b(um+|uh+|ah+|hmm+|er+|like|you know)\b/gi, '') // filler words
            .replace(/[^a-zA-Z0-9 .,!?'"\-–:;@#]/g, ' ')               // unwanted chars
            .replace(/\s{2,}/g, ' ')                                     // collapse spaces
            .trim();

          // ── Pronunciation / accent correction ────────────────────────
          const cleaned = applyPronunciationFixes(noisy);

          if (cleaned) {
            accumulatedFinal += (accumulatedFinal ? ' ' : '') + cleaned;
            justFinalized = cleaned;
          }
        } else {
          // Interim — just show the top alternative raw
          interim = result[0].transcript;
        }
      }

      // Update the visible input: show accumulated + current interim
      const displayText = (accumulatedFinal + (interim ? ' ' + interim : '')).trim();
      if (displayText) {
        setInterimText(interim);
        setInputRef.current(displayText);
      }

      // Reset silence timer every time we get new speech
      if (justFinalized || interim) {
        resetSilenceTimer(accumulatedFinal);
      }
    };

    rec.onerror = (event) => {
      const ignorable = ['no-speech', 'audio-capture', 'aborted'];
      if (ignorable.includes(event.error)) {
        // no-speech = silence; don't alert, just let silence timer handle it
        if (event.error === 'no-speech') {
          setVoiceError('No speech detected. Speak clearly near the mic.');
          setTimeout(() => setVoiceError(null), 2500);
        }
        return;
      }
      console.error('Speech error:', event.error);
      setIsListening(false);
      clearSilenceTimer();
      if (event.error === 'not-allowed') {
        setVoiceError('Mic access denied. Allow microphone permission in browser settings.');
      } else if (event.error === 'network') {
        setVoiceError('Network error. Check your connection.');
      } else {
        setVoiceError(`Recognition error: ${event.error}`);
      }
      setTimeout(() => setVoiceError(null), 4000);
    };

    rec.onend = () => {
      setIsListening(false);
      setInterimText('');
      clearSilenceTimer();
      // If there's accumulated text but silence timer didn't fire, send it now
      if (accumulatedFinal.trim()) {
        setInputRef.current(accumulatedFinal.trim());
        handleSendVoiceRef.current(accumulatedFinal.trim());
        accumulatedFinal = '';
      }
    };

    recognitionRef.current = rec;

    return () => {
      clearSilenceTimer();
      try { rec.stop(); } catch (_) { }
      window.speechSynthesis?.cancel();
    };
  }, [currentUser]); // eslint-disable-line react-hooks/exhaustive-deps



  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();

    // Primer: guarantee autoplay context passes through async boundary
    if (window.speechSynthesis) {
      let primer = new SpeechSynthesisUtterance(' ');
      primer.volume = 0;
      window.speechSynthesis.speak(primer);
    }

    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setInput("");
    setLoading(true);
    try {
      const res = await sendChat(sessionId, text, currentUser?.email, userName);
      const outputText = res.data.response;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: outputText,
          suggestions: res.data.suggestions || []
        }
      ]);
      speakReadout(outputText);
    } catch {
      const errorMsg = "Sorry, I encountered an error. Please try again.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: errorMsg },
      ]);
      speakReadout(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const toggleListen = () => {
    if (!recognitionRef.current) {
      setVoiceError('Voice recognition is not supported in this browser.');
      setTimeout(() => setVoiceError(null), 4000);
      return;
    }
    if (isListening) {
      clearSilenceTimer();
      try { recognitionRef.current.stop(); } catch (_) { }
      setIsListening(false);
      setInterimText('');
    } else {
      setVoiceError(null);
      setInterimText('');
      // Stop TTS so we don't record our own voice (resume first to avoid deadlock)
      if (window.speechSynthesis) {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        window.speechSynthesis.cancel();
      }
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        if (e.name === 'InvalidStateError') {
          // Already running — treat as success
          setIsListening(true);
        } else if (e.name === 'NotAllowedError') {
          setVoiceError('Mic access blocked. Allow microphone permission in browser settings.');
          setTimeout(() => setVoiceError(null), 5000);
        } else {
          setVoiceError('Could not start microphone: ' + e.message);
          setTimeout(() => setVoiceError(null), 4000);
        }
      }
    }
  };

  return (
    <Sheet open={open} onOpenChange={(val) => {
      setOpen(val);
      if (!val) window.speechSynthesis?.cancel();
    }}>
      <SheetTrigger asChild>
        <Button
          data-testid="chatbot-toggle"
          className={`fixed bottom-20 right-6 z-[60] h-14 w-14 rounded-full shadow-[0_0_20px_rgba(212,175,55,0.4)] ${isSpeaking ? 'bg-primary animate-pulse text-white' : 'bg-accent text-accent-foreground'} hover:shadow-[0_0_30px_rgba(212,175,55,0.6)] transition-all duration-300 hover:scale-105 active:scale-95`}
          size="icon"
        >
          <MessageSquare className="h-6 w-6" strokeWidth={1.5} />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[380px] sm:w-[440px] flex flex-col p-0" data-testid="chatbot-panel">
        <SheetHeader className="p-4 pb-3 border-b flex flex-row items-center justify-between space-y-0 relative">
          <SheetTitle className="flex items-center gap-2 font-outfit">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <Bot className="h-5 w-5 text-primary" strokeWidth={1.5} />
            </div>
            TheesAI Assistant
          </SheetTitle>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setVoiceEnabled(!voiceEnabled);
                if (voiceEnabled) window.speechSynthesis?.cancel();
              }}
              className={!voiceEnabled ? "text-muted-foreground" : "text-primary"}
              title={voiceEnabled ? "Voice Output On" : "Voice Output Off"}
            >
              {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOpen(false)}
              className="text-muted-foreground hover:bg-muted"
              title="Close chat"
            >
              <X size={20} />
            </Button>
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1 px-4">
          <div className="space-y-4 py-4">
            {messages.length === 0 && (
              <div className="text-center text-muted-foreground py-16" data-testid="chat-empty-state">
                <Bot className="h-16 w-16 mx-auto mb-4 text-primary/20" strokeWidth={1} />
                <p className="font-medium text-foreground mb-1">Hii {userName ? userName : ''}! I'm TheesAI</p>
                <p className="text-sm">Ask me about routes, weather, places, or travel tips!</p>
                <div className="mt-6 space-y-2">
                  {[
                    "Best route from Mumbai to Goa?",
                    "Weather in Kerala?",
                    "Suggest a budget trip for me",
                    "Distance between Delhi and Jaipur?",
                    "What can you do?"
                  ].map(
                    (q) => (
                      <button
                        key={q}
                        className="block w-full text-left text-sm px-3 py-2 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
                        onClick={() => {
                          setInput(q);
                        }}
                        data-testid={`chat-suggestion-${q.slice(0, 10).replace(/\s/g, "-")}`}
                      >
                        {q}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className="space-y-1 mb-6">
                <div
                  className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                  data-testid={`chat-message-${i}`}
                >
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${msg.role === "assistant" ? "bg-primary/10" : "bg-secondary/10"}`}>
                    {msg.role === "assistant" ? (
                      <Bot className="h-5 w-5 text-primary" strokeWidth={1.5} />
                    ) : (
                      <span className="text-secondary font-semibold text-sm">{userName ? userName.charAt(0).toUpperCase() : <User size={16} />}</span>
                    )}
                  </div>

                  <div className={`flex flex-col max-w-[85%] ${msg.role === "user" ? "items-end" : "items-start"}`}>
                    <span className="text-[11px] font-semibold text-muted-foreground mb-1 px-1 uppercase tracking-wider">
                      {msg.role === "user" ? (userName || "You") : "TheesAI"}
                    </span>
                    <div
                      className={`rounded-2xl px-4 py-2.5 shadow-sm ${msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-muted rounded-tl-sm ring-1 ring-border/50"
                        }`}
                    >
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    </div>
                  </div>
                </div>

                {/* Suggestions for the latest assistant message */}
                {msg.role === "assistant" && msg.suggestions && msg.suggestions.length > 0 && i === messages.length - 1 && (
                  <div className="flex flex-wrap gap-2 ml-11 mt-2">
                    {msg.suggestions.map((s, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setInput(s);
                        }}
                        className="text-[12px] px-3 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 transition-colors shadow-sm font-medium"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="space-y-1 mb-6">
                <div className="flex gap-3 flex-row">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="h-5 w-5 text-primary" strokeWidth={1.5} />
                  </div>
                  <div className="flex flex-col max-w-[85%] items-start">
                    <span className="text-[11px] font-semibold text-muted-foreground mb-1 px-1 uppercase tracking-wider">
                      TheesAI
                    </span>
                    <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm ring-1 ring-border/50">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <div className="flex flex-col gap-1 p-4 border-t bg-background z-10 w-full relative">
          {/* Inline voice error / status banner — no alert popups */}
          {voiceError && (
            <div className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 mb-1 text-center animate-fade-in">
              {voiceError}
            </div>
          )}
          {isListening && interimText && (
            <div className="text-xs text-muted-foreground italic px-1 mb-0.5 truncate">
              🎤 <span className="text-primary/80">{interimText}</span>
            </div>
          )}

          <div className="flex gap-2 items-center">
            <Button
              variant="ghost"
              size="icon"
              disabled={loading}
              className={`rounded-full shrink-0 transition-all duration-200 ${isListening
                ? 'bg-red-100 text-red-500 hover:bg-red-200 hover:text-red-600 animate-pulse shadow-md shadow-red-200'
                : 'text-slate-500 hover:text-slate-700'
                }`}
              onClick={toggleListen}
              title={isListening ? "Stop listening (auto-sends after 3.5s silence)" : "Voice input — speak clearly"}
            >
              {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </Button>

            <Input
              data-testid="chat-input"
              placeholder={
                isListening
                  ? interimText ? `"${interimText}"…` : 'Listening… speak now'
                  : 'Ask about routes, places, weather…'
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              disabled={isListening}
              className={`rounded-full transition-colors ${isListening ? 'border-red-300 bg-red-50/40 placeholder:text-red-400' : ''
                }`}
            />
            <Button
              data-testid="chat-send"
              onClick={handleSend}
              size="icon"
              disabled={loading || (!input.trim() && !isListening)}
              className="rounded-full shrink-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
