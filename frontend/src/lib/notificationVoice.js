/**
 * notificationVoice.js
 * ──────────────────────────────────────────────────────────────────────────
 * STANDALONE notification TTS utility — completely isolated from ChatBot.js.
 *
 * Rules:
 *  ✅  Used ONLY for popup/toast/alert notification messages.
 *  ✅  Uses a natural native-accent female voice per selected language.
 *  ❌  NEVER modifies window._currentUtterance (owned by ChatBot).
 *  ❌  NEVER calls speechSynthesis.cancel() — avoids interrupting chatbot speech.
 *  ❌  Does NOT access microphone, recognition, or chatbot state.
 *
 * Usage:
 *   import { speakNotification } from '@/lib/notificationVoice';
 *
 *   // language: 'English' | 'Hindi' | 'Tamil' | 'Telugu'  (optional, default 'English')
 *   speakNotification("Trip published successfully!", 'Hindi');
 */

// Dedicated anti-GC holder that is SEPARATE from window._currentUtterance
// (which is exclusively owned by the ChatBot). Using a different key ensures
// the two systems never clobber each other.
let _notifUtterance = null;

/**
 * Maps user-facing language names to BCP-47 lang codes.
 */
const LANG_MAP = {
  Hindi:   'hi-IN',
  Tamil:   'ta-IN',
  Telugu:  'te-IN',
  English: 'en-IN',
};

/**
 * Female-voice keywords per language.
 *    These are matched against voice.name (lowercase) to pick the most
 *    natural, native-sounding female voice available in the browser.
 */
const FEMALE_KEYWORDS = {
  'hi-IN': ['female', 'neerja', 'swara', 'pallavi', 'shruti', 'sita', 'lekha', 'kalpana', 'google'],
  'ta-IN': ['female', 'shruti', 'lekha', 'neerja', 'google'],
  'te-IN': ['female', 'shruti', 'lekha', 'neerja', 'google'],
  'en-IN': ['female', 'neerja', 'shruti', 'lekha', 'zira', 'heera', 'google'],
};

/**
 * Quality bonus keywords — voices with these names score higher.
 */
const QUALITY_KEYWORDS = ['google', 'natural', 'online', 'neural', 'premium', 'enhanced'];

/**
 * Pick the best available female voice for the given language code.
 * Falls back gracefully through several tiers.
 *
 * @param {string} langCode  e.g. 'hi-IN'
 * @returns {SpeechSynthesisVoice|null}
 */
function pickNotifVoice(langCode) {
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const femaleKws = FEMALE_KEYWORDS[langCode] || FEMALE_KEYWORDS['en-IN'];

  // Build scored candidate list
  const scored = voices
    .filter(v =>
      v.lang.startsWith(langCode) ||
      v.lang.startsWith(langCode.split('-')[0])
    )
    .map(v => {
      const vn = v.name.toLowerCase();
      let score = 0;

      // Language precision — exact match beats partial
      if (v.lang === langCode) score += 10;

      // Quality bonus
      if (QUALITY_KEYWORDS.some(kw => vn.includes(kw))) score += 50;

      // Female bonus
      if (femaleKws.some(kw => vn.includes(kw))) score += 100;

      return { voice: v, score };
    })
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0) return scored[0].voice;

  // Tier 2: any en-IN female
  const enFemale = voices.find(
    v => v.lang === 'en-IN' &&
    (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('neerja') || v.name.toLowerCase().includes('heera'))
  );
  if (enFemale) return enFemale;

  // Tier 3: any en-IN
  const enIn = voices.find(v => v.lang === 'en-IN');
  if (enIn) return enIn;

  // Tier 4: any English voice
  return voices.find(v => v.lang.startsWith('en')) || null;
}

/**
 * Detect language from Unicode script blocks in text.
 * Returns the matching BCP-47 code, or falls back to preference.
 *
 * @param {string} text
 * @param {string} [preferredLangCode='en-IN']
 * @returns {string}
 */
function detectLangCode(text, preferredLangCode = 'en-IN') {
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN'; // Devanagari
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN'; // Tamil
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN'; // Telugu
  return preferredLangCode;
}

/**
 * Speak a notification/alert/toast message using a natural female voice.
 *
 * Completely isolated from ChatBot TTS — uses a separate utterance holder,
 * never cancels existing speech, and does not touch chatbot state.
 *
 * @param {string} text              The notification text to speak.
 * @param {string} [language='English'] User's preferred language name.
 */
export function speakNotification(text, language = 'English') {
  if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;

  // Sanitise text (strip markdown, URLs, excess whitespace)
  const clean = text
    .replace(/[*#_`]/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!clean) return;

  const preferredLangCode = LANG_MAP[language] || 'en-IN';
  const langCode = detectLangCode(clean, preferredLangCode);

  const speak = () => {
    const utterance = new SpeechSynthesisUtterance(clean);

    // Store in our own slot — NEVER touch window._currentUtterance
    _notifUtterance = utterance;

    const voice = pickNotifVoice(langCode);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = langCode;
    }

    utterance.rate   = 0.92;
    utterance.pitch  = 1.05;
    utterance.volume = 1.0;

    utterance.onerror = (e) => {
      // Silently ignore — notification voice errors should never surface to the user
      console.warn('[NotificationVoice] TTS error:', e.error);
      _notifUtterance = null;
    };
    utterance.onend = () => { _notifUtterance = null; };

    // Chrome gets stuck in 'paused' randomly. Force a resume:
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    window.speechSynthesis.speak(utterance);
  };

  // If voices aren't loaded yet, wait for them
  if (window.speechSynthesis.getVoices().length === 0) {
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = speak;
    } else {
      window.speechSynthesis.addEventListener('voiceschanged', speak, { once: true });
    }
  } else {
    speak();
  }
}
