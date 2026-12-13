import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Route,
  Leaf,
  Cloud,
  DollarSign,
  Navigation,
  ArrowRight,
  Sparkles,
  MapPin,
  Shield,
  ChevronRight,
  CheckCircle2,
  Zap,
  Globe2,
  Clock3,
} from "lucide-react";
import TravelGlobe from "@/components/3d/TravelGlobe";

const HERO_IMG =
  "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop";

const TRAVELERS_IMG =
  "https://images.unsplash.com/photo-1759351242601-3d2811142b63?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA0MTJ8MHwxfHNlYXJjaHwyfHxoYXBweSUyMGRpdmVyc2UlMjB0cmlwJTIwYWVyaWFsJTIwdmlld3xlbnwwfHx8fDE3NzM3MzQ4OTl8MA&ixlib=rb-4.1.0&q=85";

const FEATURES = [
  {
    icon: Route,
    title: "Smart Route Comparison",
    desc: "Compare routes by time, cost, and carbon footprint with AI-powered analysis",
    path: "/routes",
  },
  {
    icon: Navigation,
    title: "Journey Companion",
    desc: "Find restaurants, hotels, hospitals & fuel stations along your route",
    path: "/routes",
  },
  {
    icon: Leaf,
    title: "Carbon Tracking",
    desc: "Track emissions and discover eco-friendly travel alternatives",
    path: "/carbon",
  },
  {
    icon: Cloud,
    title: "Weather Intelligence",
    desc: "Avoid storms and floods with weather-aware route suggestions",
    path: "/routes",
  },
  {
    icon: DollarSign,
    title: "Budget Planning",
    desc: "AI-powered destination suggestions within your travel budget",
    path: "/destinations",
  },
  {
    icon: Sparkles,
    title: "AI Travel Assistant",
    desc: "Chat with our AI for personalized travel advice anytime",
    path: "/routes",
  },
];

const STATS = [
  { value: "50+", label: "Cities Covered" },
  { value: "10K+", label: "Routes Compared" },
  { value: "98%", label: "Accuracy Rate" },
  { value: "24/7", label: "AI Support" },
];

function HomeNominatimInput({
  placeholder,
  value,
  onChange,
  onSelect,
  className,
  icon,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const wrapperRef = useRef(null);
  const debounceTimer = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      clearTimeout(debounceTimer.current);
    };
  }, []);

  const fetchSuggestions = async (query) => {
    if (!query || query.length < 3 || query === "My Location") {
      setSuggestions([]);
      return;
    }

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          query
        )}&limit=5`
      );

      const data = await res.json();

      setSuggestions((data || []).slice(0, 5));
      setIsOpen(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleInput = (e) => {
    const val = e.target.value;

    onChange(val);

    clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(val);
    }, 500);
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      {icon}

      <Input
        placeholder={placeholder}
        value={value}
        onChange={handleInput}
        onFocus={() => setIsOpen(suggestions.length > 0)}
        className={className}
      />

      {isOpen && suggestions.length > 0 && (
        <ul className="absolute z-[2000] mt-2 w-full max-h-60 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 text-left shadow-[0_20px_60px_rgba(15,23,42,0.14)]">
          {suggestions.map((s, idx) => (
            <li
              key={idx}
              className="cursor-pointer rounded-xl border-b border-slate-100 px-4 py-3 text-sm text-slate-700 transition-colors last:border-0 hover:bg-emerald-50 hover:text-slate-950"
              onClick={() => {
                onSelect(s.display_name);
                setIsOpen(false);
              }}
            >
              {s.display_name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();

  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [vehicleType, setVehicleType] = useState("car");

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        () => {
          setOrigin("My Location");
        },
        () => {
          console.log("Location access denied or unavailable.");
        }
      );
    }
  }, []);

  const handleSearch = () => {
    const finalOrigin = origin.trim() || "My Location";

    if (destination.trim()) {
      navigate(
        `/routes?origin=${encodeURIComponent(
          finalOrigin
        )}&destination=${encodeURIComponent(
          destination
        )}&vehicle=${vehicleType}`
      );
    } else {
      navigate("/routes");
    }
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#f7f8f5] text-slate-950">

      {/* =====================================================
          PREMIUM HERO
      ====================================================== */}

      <section className="relative min-h-[760px] overflow-hidden">

        <img
          src={HERO_IMG}
          alt="Scenic road"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Hero overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#07130f]/90 via-[#07130f]/55 to-[#07130f]/10" />

        <div className="absolute inset-0 bg-gradient-to-t from-[#07130f]/75 via-transparent to-black/10" />

        {/* Decorative glow */}
        <div className="absolute right-[-10%] top-[-20%] h-[520px] w-[520px] rounded-full bg-emerald-300/10 blur-3xl" />

        <div className="absolute bottom-[-20%] left-[25%] h-[420px] w-[420px] rounded-full bg-lime-300/10 blur-3xl" />

        <div className="relative z-10 mx-auto flex flex-col lg:flex-row min-h-[760px] max-w-7xl items-center lg:items-end justify-between gap-8 px-6 pb-28 pt-32 lg:px-10">

          <div className="max-w-2xl lg:max-w-3xl flex-1">

            {/* Main heading */}
            <h1
              data-testid="hero-title"
              className="max-w-4xl font-outfit text-5xl font-medium leading-[0.98] tracking-[-0.045em] text-white sm:text-7xl lg:text-[92px]"
            >
              Your journey,
              <br />
              <span className="text-lime-200">
                intelligently planned.
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-base leading-7 text-white/75 sm:text-lg">
              Plan smarter routes, discover hidden gems, track your carbon
              footprint, and make every journey count with TheesAI.
            </p>

            {/* Hero buttons */}
            <div className="mt-9 flex flex-wrap items-center gap-3">

              <Button
                onClick={handleSearch}
                className="h-14 rounded-2xl bg-lime-200 px-7 text-sm font-bold text-[#142019] shadow-[0_12px_35px_rgba(190,242,100,0.2)] transition-all hover:-translate-y-0.5 hover:bg-lime-100"
              >
                Start planning

                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>

              <Button
                variant="ghost"
                onClick={() => navigate("/destinations")}
                className="h-14 rounded-2xl border border-white/15 bg-white/10 px-7 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/15 hover:text-white"
              >
                Explore destinations
              </Button>

            </div>

            {/* Hero trust points */}
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs text-white/65">

              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-lime-200" />
                Smarter route choices
              </span>

              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-lime-200" />
                Sustainability insights
              </span>

              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-lime-200" />
                Real-time intelligence
              </span>

            </div>

          </div>

          {/* 3D Interactive Travel Globe */}
          <div className="w-full lg:w-[460px] xl:w-[500px] flex-shrink-0 flex items-center justify-center relative mt-6 lg:mt-0 lg:mb-4">
            <TravelGlobe />
          </div>

        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-7 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-white/45 md:flex">

          <span className="h-px w-8 bg-white/20" />

          Scroll to explore

          <span className="h-px w-8 bg-white/20" />

        </div>

      </section>

      {/* =====================================================
          ROUTE PLANNER
      ====================================================== */}

      <section className="relative z-30 -mt-20 px-4 sm:px-6">

        <Card className="mx-auto max-w-6xl rounded-[28px] border border-white/80 bg-white/95 shadow-[0_30px_80px_rgba(15,23,42,0.16)] backdrop-blur-2xl">

          <CardContent className="p-4 sm:p-6 lg:p-7">

            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">

              <div>

                <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">

                  <Zap className="h-3.5 w-3.5" />

                  Quick planner

                </div>

                <h2 className="font-outfit text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                  Find your best route
                </h2>

              </div>

              <p className="text-xs text-slate-500">
                Compare time, cost & sustainability
              </p>

            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_.7fr_auto]">

              {/* Origin */}
              <HomeNominatimInput
                placeholder="Starting point"
                value={origin}
                onChange={setOrigin}
                onSelect={setOrigin}
                className="h-14 rounded-2xl border-slate-200 bg-slate-50 pl-11 text-slate-900 shadow-none focus-visible:border-emerald-400 focus-visible:ring-4 focus-visible:ring-emerald-500/10"
                icon={
                  <MapPin className="absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-emerald-700" />
                }
              />

              {/* Destination */}
              <HomeNominatimInput
                placeholder="Where are you going?"
                value={destination}
                onChange={setDestination}
                onSelect={setDestination}
                className="h-14 rounded-2xl border-slate-200 bg-slate-50 pl-11 text-slate-900 shadow-none focus-visible:border-emerald-400 focus-visible:ring-4 focus-visible:ring-emerald-500/10"
                icon={
                  <MapPin className="absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-slate-500" />
                }
              />

              {/* Vehicle */}
              <Select
                value={vehicleType}
                onValueChange={setVehicleType}
              >

                <SelectTrigger
                  data-testid="hero-vehicle-select"
                  className="h-14 rounded-2xl border-slate-200 bg-slate-50 px-4 text-slate-900 shadow-none focus:ring-emerald-500/10"
                >
                  <SelectValue />
                </SelectTrigger>

                <SelectContent className="rounded-2xl border-slate-200 shadow-xl">

                  <SelectItem value="car">
                    Car
                  </SelectItem>

                  <SelectItem value="suv">
                    SUV
                  </SelectItem>

                  <SelectItem value="motorcycle">
                    Motorcycle
                  </SelectItem>

                  <SelectItem value="bus">
                    Bus
                  </SelectItem>

                  <SelectItem value="ev">
                    Electric Vehicle
                  </SelectItem>

                </SelectContent>

              </Select>

              {/* Search */}
              <Button
                data-testid="hero-search-btn"
                onClick={handleSearch}
                className="h-14 rounded-2xl bg-[#142019] px-7 font-semibold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#1d2c23]"
              >
                Find route

                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>

            </div>

          </CardContent>

        </Card>

      </section>

      {/* =====================================================
          STATS
      ====================================================== */}

      <section className="px-6 py-20 lg:py-24">

        <div className="mx-auto grid max-w-6xl grid-cols-2 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm md:grid-cols-4">

          {STATS.map((s, i) => (

            <div
              key={i}
              className={`relative px-5 py-8 text-center sm:px-8 ${
                i !== STATS.length - 1
                  ? "md:border-r md:border-slate-100"
                  : ""
              }`}
            >

              <p className="font-outfit text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
                {s.value}
              </p>

              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:text-xs">
                {s.label}
              </p>

            </div>

          ))}

        </div>

      </section>

      {/* =====================================================
          FEATURES
      ====================================================== */}

      <section className="bg-[#eef3ee] px-6 py-24 lg:py-32">

        <div className="mx-auto max-w-7xl">

          <div className="mb-14 flex flex-col justify-between gap-7 md:flex-row md:items-end">

            <div className="max-w-2xl">

              <div className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
                Built for better journeys
              </div>

              <h2
                data-testid="features-heading"
                className="font-outfit text-4xl font-medium leading-tight tracking-[-0.035em] text-slate-950 sm:text-6xl"
              >
                Everything you need for a{" "}
                <span className="text-emerald-700">
                  better trip.
                </span>
              </h2>

            </div>

            <p className="max-w-sm text-sm leading-6 text-slate-500">
              One intelligent travel platform connecting routes,
              destinations, sustainability and real-world journey support.
            </p>

          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {FEATURES.map((f, i) => (

              <Card
                key={i}
                onClick={() => navigate(f.path)}
                data-testid={`feature-card-${i}`}
                className="group cursor-pointer overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_22px_55px_rgba(15,23,42,0.10)]"
              >

                <CardContent className="relative p-7 sm:p-8">

                  <div className="absolute right-6 top-6 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-300 transition-all group-hover:border-emerald-200 group-hover:bg-emerald-50 group-hover:text-emerald-700">

                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />

                  </div>

                  <div className="mb-12 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef3ee] text-slate-800 transition-all duration-300 group-hover:bg-[#142019] group-hover:text-lime-200">

                    <f.icon
                      className="h-6 w-6"
                      strokeWidth={1.6}
                    />

                  </div>

                  <div className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    0{i + 1}
                  </div>

                  <h3 className="font-outfit text-xl font-semibold tracking-tight text-slate-950">
                    {f.title}
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-slate-500">
                    {f.desc}
                  </p>

                </CardContent>

              </Card>

            ))}

          </div>

        </div>

      </section>

      {/* =====================================================
          AI INTELLIGENCE SECTION
      ====================================================== */}

      <section className="px-6 py-20 lg:py-28">

        <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-[1.2fr_.8fr]">

          {/* AI panel */}
          <div className="relative overflow-hidden rounded-[30px] bg-[#142019] p-8 text-white sm:p-12">

            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-lime-200/10 blur-3xl" />

            <div className="relative">

              <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-200 text-[#142019]">
                <Sparkles className="h-5 w-5" />
              </div>

              <div className="max-w-xl">

                <h3 className="font-outfit text-3xl font-medium tracking-tight sm:text-5xl">
                  Intelligence that travels with you.
                </h3>

                <p className="mt-5 max-w-lg text-sm leading-7 text-white/60 sm:text-base">
                  Get context-aware travel recommendations, route insights
                  and practical information exactly when you need it.
                </p>

              </div>

              <div className="mt-9 grid grid-cols-1 gap-3 sm:grid-cols-3">

                {[
                  [Clock3, "Time-aware"],
                  [Globe2, "Location-aware"],
                  [Leaf, "Eco-aware"],
                ].map(([Icon, label]) => (

                  <div
                    key={label}
                    className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"
                  >

                    <Icon className="mb-5 h-5 w-5 text-lime-200" />

                    <span className="text-sm font-medium">
                      {label}
                    </span>

                  </div>

                ))}

              </div>

            </div>

          </div>

          {/* Sustainability panel */}
          <div className="rounded-[30px] border border-slate-200 bg-[#eef3ee] p-8 sm:p-10">

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-sm">
              <Leaf className="h-5 w-5" />
            </div>

            <h3 className="mt-8 font-outfit text-3xl font-medium tracking-tight text-slate-950">
              Travel with a lighter footprint.
            </h3>

            <p className="mt-4 text-sm leading-6 text-slate-500">
              Understand the environmental impact of your journey and
              discover more sustainable alternatives.
            </p>

            <Button
              onClick={() => navigate("/carbon")}
              className="mt-8 rounded-xl bg-white text-slate-950 shadow-sm hover:bg-white/80"
            >
              Explore carbon tracking

              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

          </div>

        </div>

      </section>

      {/* =====================================================
          CTA
      ====================================================== */}

      <section className="relative overflow-hidden px-6 py-24 sm:py-32">

        <img
          src={TRAVELERS_IMG}
          alt="Travelers"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-0 bg-[#07130f]/80" />

        <div className="absolute inset-0 bg-gradient-to-b from-[#07130f]/35 to-[#07130f]/90" />

        <div className="relative z-10 mx-auto max-w-4xl text-center">

          <div className="mx-auto mb-7 flex h-14 w-14 items-center justify-center rounded-2xl border border-lime-200/20 bg-lime-200/10 text-lime-200 backdrop-blur">
            <Shield className="h-6 w-6" strokeWidth={1.5} />
          </div>

          <h2 className="font-outfit text-4xl font-medium leading-tight tracking-[-0.035em] text-white sm:text-6xl lg:text-7xl">
            Travel smarter.
            <br />
            <span className="text-lime-200">
              Go further.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-white/65 sm:text-lg">
            Join travelers using TheesAI to make better decisions,
            save time, manage costs and travel more consciously.
          </p>

          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">

            <Button
              onClick={() => navigate("/routes")}
              className="h-14 rounded-2xl bg-lime-200 px-8 font-semibold text-[#142019] hover:bg-lime-100"
            >
              Plan your trip

              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

            <Button
              onClick={() => navigate("/destinations")}
              variant="outline"
              className="h-14 rounded-2xl border-white/20 bg-white/5 px-8 font-semibold text-white backdrop-blur hover:bg-white hover:text-[#142019]"
            >
              Explore destinations
            </Button>

          </div>

        </div>

      </section>

      {/* =====================================================
          FOOTER
      ====================================================== */}

      <footer className="border-t border-slate-200 bg-white px-6 py-10">

        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 md:flex-row">

          <div className="flex items-center gap-3 font-outfit text-xl font-semibold tracking-tight text-slate-950">

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#142019] text-lime-200">

              <Route className="h-4 w-4" />

            </div>

            Thees
            <span className="text-emerald-700">
              AI
            </span>

          </div>

          <p className="text-center text-xs text-slate-400">
            © 2026 TheesAI. AI-powered travel planning.
          </p>

          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">

            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

            Built for better journeys

          </div>

        </div>

      </footer>

    </div>
  );
}