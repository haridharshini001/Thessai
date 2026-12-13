import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { speakNotification } from "@/lib/notificationVoice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { carbonCalculator } from "@/lib/api";
import { db, auth } from "@/lib/firebase";
import { signInAnonymously } from "firebase/auth";
import {
  collection,
  addDoc,
  onSnapshot,
  doc,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import CarbonEmissionComparison from "@/components/Features/CarbonEmissionComparison";
import EcoTravelScene from "@/components/3d/EcoTravelScene";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Leaf,
  Loader2,
  Users,
  Route,
  Car,
  Bike,
  Bus,
  Plane,
  Zap,
  BarChart3,
  Bell,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight,
  Sparkles,
  TreePine,
  MapPin,
  CalendarDays,
  ShieldCheck,
  MessageCircle,
  Send,
  X,
  Plus,
  Navigation,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

import { toast } from "sonner";

const VEHICLE_LIMITS = {
  car: 4,
  suv: 7,
  van: 12,
  motorcycle: 2,
  bus: 60,
  train: 1000,
  flight: 500,
  ev: 4,
};

const VEHICLE_OPTIONS = [
  { value: "car", label: "Car", icon: Car },
  { value: "suv", label: "SUV", icon: Car },
  { value: "van", label: "Van", icon: Car },
  { value: "motorcycle", label: "Motorcycle", icon: Bike },
  { value: "bus", label: "Bus", icon: Bus },
  { value: "train", label: "Train", icon: Route },
  { value: "flight", label: "Flight", icon: Plane },
  { value: "ev", label: "Electric Vehicle", icon: Zap },
];

export default function CarbonTracker() {
  const { currentUser } = useAuth();

  const currentUserId =
    currentUser?._id ||
    currentUser?.uid ||
    currentUser?.email ||
    "anonymous_id";

  const currentUserName =
    currentUser?.displayName ||
    currentUser?.email?.split("@")[0] ||
    "Passenger";

  const userLang = currentUser?.preferredLanguage || "English";

  const notify = useCallback(
    (type, msg) => {
      toast[type](msg);
      speakNotification(msg, userLang);
    },
    [userLang]
  );

  const [vehicleType, setVehicleType] = useState(() => {
    if (
      currentUser?.preferred_travel_modes &&
      currentUser.preferred_travel_modes.length > 0
    ) {
      const modeMap = {
        Car: "car",
        Bike: "motorcycle",
        Bus: "bus",
        Train: "train",
        Flight: "flight",
        EV: "ev",
        "Public Transport": "bus",
      };

      return (
        modeMap[currentUser.preferred_travel_modes[0]] || "car"
      );
    }

    return "car";
  });

  const [mileage, setMileage] = useState("20");
  const [distance, setDistance] = useState("150");
  const [passengers, setPassengers] = useState("2");

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const [carpools, setCarpools] = useState([]);

  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [departureHour, setDepartureHour] = useState("");
  const [departureMinute, setDepartureMinute] = useState("");
  const [departureAmPm, setDepartureAmPm] = useState("AM");

  const [chatInputs, setChatInputs] = useState({});
  const [requestSeats, setRequestSeats] = useState({});

  /* -----------------------------------------------------------
     FIREBASE AUTH
  ----------------------------------------------------------- */

  useEffect(() => {
    if (!auth.currentUser) {
      signInAnonymously(auth).catch((e) =>
        console.warn("Firebase anonymous auth failed:", e)
      );
    }
  }, []);

  /* -----------------------------------------------------------
     FIRESTORE REALTIME CARPOOLS
  ----------------------------------------------------------- */

  useEffect(() => {
    const timer = setTimeout(() => {
      const unsubscribe = onSnapshot(
        collection(db, "joint_trips"),
        (snapshot) => {
          const trips = snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }));

          setCarpools(trips);
        },
        (error) => {
          console.error(
            "Firestore listen error:",
            error.code,
            error.message
          );

          if (error.code === "permission-denied") {
            signInAnonymously(auth).catch(() => {});
          }
        }
      );

      return () => unsubscribe();
    }, 800);

    return () => clearTimeout(timer);
  }, []);

  /* -----------------------------------------------------------
     SYNC USER PROFILE DATA
  ----------------------------------------------------------- */

  useEffect(() => {
    if (!currentUser || !currentUserId || carpools.length === 0) {
      return;
    }

    carpools.forEach((pool) => {
      let needsUpdate = false;
      const updates = {};

      if (pool.driverId === currentUserId) {
        if (
          pool.driverPhone !== (currentUser.phone || "") ||
          pool.driverAge !== (currentUser.age || "") ||
          pool.driverEmergencyContact !==
            (currentUser.emergencyContact || "")
        ) {
          updates.driverPhone = currentUser.phone || "";
          updates.driverAge = currentUser.age || "";
          updates.driverEmergencyContact =
            currentUser.emergencyContact || "";

          needsUpdate = true;
        }
      }

      if (pool.passengers) {
        const index = pool.passengers.findIndex(
          (p) => p.id === currentUserId
        );

        if (index !== -1) {
          const passenger = pool.passengers[index];

          if (
            passenger.phone !== (currentUser.phone || "") ||
            passenger.age !== (currentUser.age || "") ||
            passenger.emergencyContact !==
              (currentUser.emergencyContact || "")
          ) {
            const updatedPassengers = [...pool.passengers];

            updatedPassengers[index] = {
              ...passenger,
              phone: currentUser.phone || "",
              age: currentUser.age || "",
              emergencyContact:
                currentUser.emergencyContact || "",
            };

            updates.passengers = updatedPassengers;
            needsUpdate = true;
          }
        }
      }

      if (pool.joinRequests) {
        const index = pool.joinRequests.findIndex(
          (request) => request.id === currentUserId
        );

        if (index !== -1) {
          const request = pool.joinRequests[index];

          if (
            request.phone !== (currentUser.phone || "") ||
            request.age !== (currentUser.age || "") ||
            request.emergencyContact !==
              (currentUser.emergencyContact || "")
          ) {
            const updatedRequests = [...pool.joinRequests];

            updatedRequests[index] = {
              ...request,
              phone: currentUser.phone || "",
              age: currentUser.age || "",
              emergencyContact:
                currentUser.emergencyContact || "",
            };

            updates.joinRequests = updatedRequests;
            needsUpdate = true;
          }
        }
      }

      if (needsUpdate) {
        updateDoc(doc(db, "joint_trips", pool.id), updates).catch(
          (error) =>
            console.warn(
              "Failed to sync trip data:",
              error
            )
        );
      }
    });
  }, [carpools, currentUser, currentUserId]);

  /* -----------------------------------------------------------
     PASSENGER CHANGE
  ----------------------------------------------------------- */

  const handlePassengerChange = (value) => {
    if (value === "") {
      setPassengers("");
      return;
    }

    let number = parseInt(value);

    const limit = VEHICLE_LIMITS[vehicleType] || 4;

    if (number > limit) {
      number = limit;
    }

    if (number < 1) {
      number = 1;
    }

    setPassengers(number.toString());
  };

  /* -----------------------------------------------------------
     CALCULATE CARBON
  ----------------------------------------------------------- */

  const handleCalculate = async () => {
    const dist = parseFloat(distance);
    const pax = parseInt(passengers);

    if (!dist || dist <= 0) {
      notify("error", "Please enter a valid distance.");
      return;
    }

    setLoading(true);

    try {
      const customMileage = [
        "car",
        "suv",
        "motorcycle",
        "van",
        "bus",
      ].includes(vehicleType)
        ? parseFloat(mileage)
        : null;

      const response = await carbonCalculator(
        vehicleType,
        dist,
        pax || 1,
        currentUser?.email,
        customMileage
      );

      const data = response.data;

      if (!data.peer_comparison) {
        data.peer_comparison = {
          average: parseFloat(
            (data.total_emissions_kg * 1.2).toFixed(2)
          ),
          top_eco: parseFloat(
            (data.total_emissions_kg * 0.4).toFixed(2)
          ),
          rank: Math.floor(Math.random() * 20) + 5,
        };
      }

      setResult(data);

      notify(
        "success",
        "Your carbon footprint has been calculated."
      );
    } catch (error) {
      console.warn(
        "Carbon API unavailable. Using local calculation."
      );

      const factors = {
        car: 0.21,
        suv: 0.28,
        van: 0.25,
        motorcycle: 0.11,
        bus: 0.1,
        train: 0.04,
        flight: 0.25,
        ev: 0.05,
        walk: 0,
        bicycle: 0,
      };

      const baseFactor = factors[vehicleType] || 0.21;

      const totalEmissions = dist * baseFactor;
      const perPerson =
        totalEmissions / (pax || 1);

      const comparison = {};

      Object.keys(factors).forEach((vehicle) => {
        comparison[vehicle] = parseFloat(
          (dist * factors[vehicle]).toFixed(2)
        );
      });

      const customMileage = [
        "car",
        "suv",
        "motorcycle",
        "van",
        "bus",
      ].includes(vehicleType)
        ? parseFloat(mileage)
        : null;

      const fuelCost =
        customMileage && customMileage > 0
          ? parseFloat(
              ((dist / customMileage) * 104).toFixed(2)
            )
          : null;

      setResult({
        total_emissions_kg: parseFloat(
          totalEmissions.toFixed(2)
        ),
        per_person_emissions_kg: parseFloat(
          perPerson.toFixed(2)
        ),
        distance_km: dist,
        trees_equivalent: Math.ceil(
          totalEmissions / 21
        ),
        comparison,
        fuel_cost: fuelCost,

        eco_suggestions: [
          "Consider taking a train or bus for this route to reduce your carbon footprint.",
          "Carpooling with another passenger can reduce your per-person emissions.",
          "Electric vehicles can significantly reduce emissions for road journeys.",
        ],

        peer_comparison: {
          average: parseFloat(
            (totalEmissions * 1.2).toFixed(2)
          ),
          top_eco: parseFloat(
            (totalEmissions * 0.4).toFixed(2)
          ),
          rank: Math.floor(Math.random() * 20) + 5,
        },
      });
    } finally {
      setLoading(false);
    }
  };

  /* -----------------------------------------------------------
     PUBLISH TRIP
  ----------------------------------------------------------- */

  const handlePublishTrip = async () => {
    if (!currentUser) {
      notify(
        "error",
        "Please login first to publish a trip."
      );
      return;
    }

    if (
      !currentUser.phone ||
      !currentUser.age ||
      !currentUser.emergencyContact
    ) {
      notify(
        "error",
        "Please complete your Profile details before publishing a trip."
      );
      return;
    }

    const departureTime =
      departureHour && departureMinute
        ? `${departureHour}:${departureMinute} ${departureAmPm}`
        : "";

    if (
      !source.trim() ||
      !destination.trim() ||
      !departureDate.trim() ||
      !departureTime.trim()
    ) {
      notify(
        "error",
        "Please enter source, destination, date and time."
      );
      return;
    }

    try {
      const seatsInput = parseInt(passengers) || 1;

      await addDoc(collection(db, "joint_trips"), {
        driver: currentUserName,
        driverId: currentUserId,
        driverEmail: currentUser?.email || "",

        driverPhone: currentUser?.phone || "",
        driverAge: currentUser?.age || "",
        driverEmergencyContact:
          currentUser?.emergencyContact || "",

        vehicle: vehicleType,

        capacity: seatsInput + 1,
        occupied: 1,

        source: source.trim(),
        destination: destination.trim(),

        route: `${source.trim()} to ${destination.trim()}`,

        distance: parseFloat(distance) || 100,

        departureDate,
        departure: departureTime,

        timestamp: new Date(),

        passengers: [],
        joinRequests: [],
        messages: [],

        isClosed: false,
      });

      setSource("");
      setDestination("");
      setDepartureDate("");
      setDepartureHour("");
      setDepartureMinute("");
      setDepartureAmPm("AM");

      notify(
        "success",
        "Trip published successfully!"
      );
    } catch (error) {
      console.error(error);

      notify(
        "error",
        "Could not publish the trip."
      );
    }
  };

  /* -----------------------------------------------------------
     REQUEST TO JOIN
  ----------------------------------------------------------- */

  const handleRequestJoin = async (pool) => {
    if (!currentUser) {
      notify(
        "error",
        "Please login to join a carpool."
      );
      return;
    }

    if (
      !currentUser.phone ||
      !currentUser.age ||
      !currentUser.emergencyContact
    ) {
      notify(
        "error",
        "Please complete your Profile details before joining."
      );
      return;
    }

    const alreadyRequested =
      pool.joinRequests?.some(
        (request) => request.id === currentUserId
      );

    const alreadyJoined =
      pool.passengers?.some(
        (passenger) => passenger.id === currentUserId
      );

    if (alreadyRequested || alreadyJoined) {
      notify(
        "info",
        "You have already requested or joined this trip."
      );
      return;
    }

    try {
      const seatsRequested =
        parseInt(requestSeats[pool.id]) || 1;

      await updateDoc(
        doc(db, "joint_trips", pool.id),
        {
          joinRequests: arrayUnion({
            id: currentUserId,
            name: currentUserName,
            email: currentUser?.email || "",
            phone: currentUser?.phone || "",
            age: currentUser?.age || "",
            emergencyContact:
              currentUser?.emergencyContact || "",
            seats: seatsRequested,
            status: "pending",
            timestamp: new Date().toISOString(),
          }),
        }
      );

      notify(
        "success",
        "Join request sent successfully."
      );
    } catch (error) {
      console.error(error);

      notify(
        "error",
        "Failed to send join request."
      );
    }
  };

  /* -----------------------------------------------------------
     ACCEPT / DECLINE REQUEST
  ----------------------------------------------------------- */

  const handleRequestDecision = async (
    pool,
    request,
    accepted
  ) => {
    try {
      const oldRequest = pool.joinRequests?.find(
        (item) => item.id === request.id
      );

      if (!oldRequest) {
        return;
      }

      const updates = {
        joinRequests: arrayRemove(oldRequest),
      };

      if (accepted) {
        const seats = request.seats || 1;

        updates.passengers = arrayUnion({
          id: request.id,
          name: request.name,
          email: request.email,
          phone: request.phone || "",
          age: request.age || "",
          emergencyContact:
            request.emergencyContact || "",
          seats,
        });

        updates.occupied =
          (pool.occupied || 1) + seats;

        await updateDoc(
          doc(db, "joint_trips", pool.id),
          updates
        );

        notify(
          "success",
          `${request.name} has been accepted to your trip.`
        );
      } else {
        await updateDoc(
          doc(db, "joint_trips", pool.id),
          updates
        );

        notify(
          "info",
          `${request.name}'s request was declined.`
        );
      }
    } catch (error) {
      console.error(error);

      notify(
        "error",
        "Failed to process request."
      );
    }
  };

  /* -----------------------------------------------------------
     LEAVE CARPOOL
  ----------------------------------------------------------- */

  const handleLeaveCarpool = async (pool) => {
    try {
      const passengerData =
        pool.passengers?.find(
          (passenger) =>
            passenger.id === currentUserId
        );

      const requestData =
        pool.joinRequests?.find(
          (request) =>
            request.id === currentUserId
        );

      const updates = {};

      if (passengerData) {
        updates.passengers =
          arrayRemove(passengerData);

        const seats =
          passengerData.seats || 1;

        updates.occupied =
          pool.occupied > seats
            ? pool.occupied - seats
            : 1;
      }

      if (requestData) {
        updates.joinRequests =
          arrayRemove(requestData);
      }

      await updateDoc(
        doc(db, "joint_trips", pool.id),
        updates
      );

      notify(
        "info",
        "You have left the carpool."
      );
    } catch (error) {
      notify(
        "error",
        "Failed to leave carpool."
      );
    }
  };

  /* -----------------------------------------------------------
     CLOSE TRIP
  ----------------------------------------------------------- */

  const handleCloseTrip = async (poolId) => {
    try {
      await updateDoc(
        doc(db, "joint_trips", poolId),
        {
          isClosed: true,
        }
      );

      notify(
        "success",
        "Trip closed successfully."
      );
    } catch (error) {
      notify(
        "error",
        "Failed to close trip."
      );
    }
  };

  /* -----------------------------------------------------------
     SEND CHAT MESSAGE
  ----------------------------------------------------------- */

  const handleSendMessage = async (poolId) => {
    const text = chatInputs[poolId];

    if (!text || !text.trim()) {
      return;
    }

    try {
      await updateDoc(
        doc(db, "joint_trips", poolId),
        {
          messages: arrayUnion({
            senderId: currentUserId,
            senderName: currentUserName,
            text: text.trim(),
            timestamp: new Date().toISOString(),
          }),
        }
      );

      setChatInputs((previous) => ({
        ...previous,
        [poolId]: "",
      }));
    } catch (error) {
      notify(
        "error",
        "Failed to send message."
      );
    }
  };

  /* -----------------------------------------------------------
     CHART DATA
  ----------------------------------------------------------- */

  const chartData = result?.comparison
    ? Object.entries(result.comparison)
        .filter(
          ([key]) =>
            !["bicycle", "walk"].includes(key)
        )
        .map(([key, value]) => {
          let occupancy = 1;

          if (key === vehicleType) {
            occupancy = parseInt(passengers) || 1;
          } else if (
            key === "car" ||
            key === "suv"
          ) {
            occupancy = 2;
          } else if (key === "bus") {
            occupancy = 25;
          } else if (key === "train") {
            occupancy = 200;
          } else if (key === "flight") {
            occupancy = 150;
          }

          return {
            name:
              key.charAt(0).toUpperCase() +
              key.slice(1),

            emissions: parseFloat(
              (value / occupancy).toFixed(2)
            ),

            isSelected:
              key === vehicleType,
          };
        })
        .sort(
          (a, b) =>
            b.emissions - a.emissions
        )
    : [];

  const filteredCarpools = carpools;

  const myPendingRequests = carpools.filter(
    (pool) =>
      pool.driverId === currentUserId &&
      pool.joinRequests?.some(
        (request) =>
          request.status === "pending"
      )
  );

  const hasIncompleteProfile =
    currentUser &&
    (!currentUser.phone ||
      !currentUser.age ||
      !currentUser.emergencyContact);

  /* -----------------------------------------------------------
     UI
  ----------------------------------------------------------- */

  return (
    <div
      className="min-h-screen bg-[#F7FAF8] text-slate-900 overflow-x-hidden"
      data-testid="carbon-tracker-page"
    >
      {/* BACKGROUND */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-emerald-200/20 blur-3xl" />
        <div className="absolute top-[35%] -right-40 w-[500px] h-[500px] rounded-full bg-sky-200/20 blur-3xl" />
        <div className="absolute bottom-0 left-[30%] w-[500px] h-[400px] rounded-full bg-amber-100/20 blur-3xl" />
      </div>

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-24">

        {/* PROFILE ALERT */}
        {hasIncompleteProfile && (
          <div className="mb-8 rounded-[2rem] border border-amber-200 bg-[#FFF9ED] p-5 md:p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6 text-amber-600" />
                </div>

                <div>
                  <p className="font-black text-sm text-slate-800">
                    Complete your travel profile
                  </p>

                  <p className="text-xs text-slate-500 mt-1 max-w-xl">
                    Add your phone, age and emergency
                    contact to unlock community carpool
                    features.
                  </p>
                </div>
              </div>

              <Button
                onClick={() =>
                  (window.location.href =
                    "/profile")
                }
                className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold px-6"
              >
                Complete Profile
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* PENDING REQUESTS */}
        {myPendingRequests.length > 0 && (
          <div className="mb-8 space-y-3">
            {myPendingRequests.map((pool) =>
              pool.joinRequests
                ?.filter(
                  (request) =>
                    request.status === "pending"
                )
                .map((request) => (
                  <div
                    key={`${pool.id}-${request.id}`}
                    className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 md:p-5"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black">
                          {request.name
                            ?.charAt(0)
                            ?.toUpperCase() ||
                            "?"}
                        </div>

                        <div>
                          <p className="text-sm font-black text-slate-800">
                            New carpool request
                          </p>

                          <p className="text-xs text-slate-500">
                            {request.name} wants to join
                            your trip to{" "}
                            {pool.destination}.
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          onClick={() =>
                            handleRequestDecision(
                              pool,
                              request,
                              true
                            )
                          }
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Accept
                        </Button>

                        <Button
                          onClick={() =>
                            handleRequestDecision(
                              pool,
                              request,
                              false
                            )
                          }
                          variant="outline"
                          className="rounded-xl border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold"
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Decline
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
            )}
          </div>
        )}

        {/* HERO */}
        <section className="relative mb-14 md:mb-20">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 lg:gap-12">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 backdrop-blur px-4 py-2 shadow-sm mb-6">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-700">
                  Sustainable Travel Intelligence
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tight leading-[1.02] text-slate-900">
                Travel smarter.
                <br />

                <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-500 bg-clip-text text-transparent">
                  Leave a lighter footprint.
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-sm md:text-lg leading-relaxed text-slate-500 font-medium">
                Understand the environmental impact of your
                journey, compare travel modes and discover
                smarter ways to travel together.
              </p>

              <div className="flex flex-wrap gap-3 mt-8">
                <div className="flex items-center gap-2 rounded-xl bg-white border border-slate-100 px-4 py-3 shadow-sm hover:border-emerald-200 transition-all duration-300 hover:-translate-y-0.5">
                  <Leaf className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-600">
                    Carbon insights
                  </span>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-white border border-slate-100 px-4 py-3 shadow-sm hover:border-sky-200 transition-all duration-300 hover:-translate-y-0.5">
                  <Users className="w-4 h-4 text-sky-600" />
                  <span className="text-xs font-bold text-slate-600">
                    Community carpool
                  </span>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-white border border-slate-100 px-4 py-3 shadow-sm hover:border-teal-200 transition-all duration-300 hover:-translate-y-0.5">
                  <TreePine className="w-4 h-4 text-teal-600" />
                  <span className="text-xs font-bold text-slate-600">
                    Eco alternatives
                  </span>
                </div>
              </div>
            </div>

            {/* 3D ECO TRAVEL SCENE */}
            <div className="w-full lg:w-[480px] xl:w-[520px] shrink-0">
              <EcoTravelScene />
            </div>
          </div>
        </section>

        {/* MAIN GRID */}
        <section className="grid grid-cols-1 lg:grid-cols-[390px_1fr] gap-8 items-start">

          {/* CALCULATOR */}
          <div className="lg:sticky lg:top-24">
            <div className="rounded-[2rem] bg-white border border-slate-100 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.25)] overflow-hidden">

              {/* CARD HEADER */}
              <div className="p-6 md:p-7 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 text-emerald-600" />
                    </div>

                    <div>
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">
                        Carbon Calculator
                      </p>

                      <h2 className="text-lg font-black text-slate-800">
                        Journey Impact
                      </h2>
                    </div>
                  </div>

                  <Sparkles className="w-5 h-5 text-amber-400" />
                </div>
              </div>

              <div className="p-6 md:p-7 space-y-5">

                {/* VEHICLE */}
                <div>
                  <label className="block text-[9px] font-black uppercase tracking-[0.18em] text-slate-400 mb-2">
                    Travel Mode
                  </label>

                  <Select
                    value={vehicleType}
                    onValueChange={(value) => {
                      setVehicleType(value);

                      const limit =
                        VEHICLE_LIMITS[value] || 4;

                      if (
                        parseInt(passengers) >
                        limit
                      ) {
                        setPassengers(
                          limit.toString()
                        );
                      }

                      const defaultMileage = {
                        car: "20",
                        suv: "14",
                        van: "12",
                        motorcycle: "50",
                        bus: "6",
                      };

                      if (defaultMileage[value]) {
                        setMileage(
                          defaultMileage[value]
                        );
                      }
                    }}
                  >
                    <SelectTrigger className="h-13 rounded-xl border-slate-200 bg-slate-50 font-bold text-slate-700 focus:ring-emerald-500/20">
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent className="rounded-xl bg-white">
                      {VEHICLE_OPTIONS.map((vehicle) => {
                        const Icon = vehicle.icon;

                        return (
                          <SelectItem
                            key={vehicle.value}
                            value={vehicle.value}
                            className="rounded-lg py-3"
                          >
                            <span className="flex items-center gap-3 font-bold">
                              <Icon className="w-4 h-4 text-emerald-600" />
                              {vehicle.label}
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                {/* MILEAGE */}
                {[
                  "car",
                  "suv",
                  "van",
                  "motorcycle",
                  "bus",
                ].includes(vehicleType) && (
                  <div>
                    <label className="block text-[9px] font-black uppercase tracking-[0.18em] text-slate-400 mb-2">
                      Vehicle Mileage
                    </label>

                    <div className="relative">
                      <Input
                        type="number"
                        value={mileage}
                        onChange={(e) =>
                          setMileage(
                            e.target.value
                          )
                        }
                        className="h-13 rounded-xl border-slate-200 bg-slate-50 pr-20 font-black text-slate-800"
                        placeholder="20"
                      />

                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                        km/L
                      </span>
                    </div>
                  </div>
                )}
                {/* DISTANCE */}
                <div>
                  <label className="block text-[9px] font-black uppercase tracking-[0.18em] text-slate-400 mb-2">
                    Journey Distance
                  </label>

                  <div className="relative">
                    <Input
                      type="number"
                      value={distance}
                      onChange={(e) =>
                        setDistance(
                          e.target.value
                        )
                      }
                      className="h-13 rounded-xl border-slate-200 bg-slate-50 pr-16 font-black text-slate-800"
                      placeholder="150"
                    />

                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                      KM
                    </span>
                  </div>
                </div>

                {/* PASSENGERS */}
                <div>
                  <label className="block text-[9px] font-black uppercase tracking-[0.18em] text-slate-400 mb-2">
                    Total Passengers
                  </label>

                  <div className="relative">
                    <Input
                      type="number"
                      value={passengers}
                      onChange={(e) =>
                        handlePassengerChange(
                          e.target.value
                        )
                      }
                      className="h-13 rounded-xl border-slate-200 bg-slate-50 pr-24 font-black text-slate-800"
                    />

                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                      PEOPLE
                    </span>
                  </div>
                </div>

                {/* CALCULATE */}
                <Button
                  onClick={handleCalculate}
                  disabled={loading}
                  className="w-full h-14 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-black uppercase tracking-[0.15em] text-[10px] shadow-lg transition-all"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Calculating
                    </>
                  ) : (
                    <>
                      Calculate Carbon
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>

                {/* DIVIDER */}
                <div className="flex items-center gap-3 py-2">
                  <div className="h-px bg-slate-100 flex-1" />
                  <span className="text-[8px] font-black uppercase tracking-widest text-slate-300">
                    Or travel together
                  </span>
                  <div className="h-px bg-slate-100 flex-1" />
                </div>

                {/* PUBLISH TRIP */}
                <div className="rounded-2xl bg-[#F5FAF7] border border-emerald-100 p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <Users className="w-4 h-4 text-emerald-700" />
                    </div>

                    <div>
                      <p className="text-xs font-black text-slate-800">
                        Publish a Carpool
                      </p>

                      <p className="text-[9px] text-slate-400 font-medium">
                        Share your journey
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">

                    {/* SOURCE / DESTINATION */}
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        placeholder="From"
                        value={source}
                        onChange={(e) =>
                          setSource(
                            e.target.value
                          )
                        }
                        className="h-11 rounded-xl bg-white border-slate-200 text-xs font-bold"
                      />

                      <Input
                        placeholder="To"
                        value={destination}
                        onChange={(e) =>
                          setDestination(
                            e.target.value
                          )
                        }
                        className="h-11 rounded-xl bg-white border-slate-200 text-xs font-bold"
                      />
                    </div>

                    {/* DATE */}
                    <Input
                      type="date"
                      value={departureDate}
                      onChange={(e) =>
                        setDepartureDate(
                          e.target.value
                        )
                      }
                      className="h-11 rounded-xl bg-white border-slate-200 text-xs font-bold"
                    />

                    {/* TIME */}
                    <div className="flex gap-1">
                      <Select
                        value={departureHour}
                        onValueChange={
                          setDepartureHour
                        }
                      >
                        <SelectTrigger className="h-11 rounded-xl bg-white border-slate-200 flex-1 text-xs font-bold">
                          <SelectValue placeholder="HH" />
                        </SelectTrigger>

                        <SelectContent className="bg-white rounded-xl">
                          {Array.from(
                            { length: 12 },
                            (_, i) => {
                              const hour =
                                String(i + 1).padStart(
                                  2,
                                  "0"
                                );

                              return (
                                <SelectItem
                                  key={hour}
                                  value={hour}
                                >
                                  {hour}
                                </SelectItem>
                              );
                            }
                          )}
                        </SelectContent>
                      </Select>

                      <Select
                        value={departureMinute}
                        onValueChange={
                          setDepartureMinute
                        }
                      >
                        <SelectTrigger className="h-11 rounded-xl bg-white border-slate-200 flex-1 text-xs font-bold">
                          <SelectValue placeholder="MM" />
                        </SelectTrigger>

                        <SelectContent className="bg-white rounded-xl">
                          {[
                            "00",
                            "05",
                            "10",
                            "15",
                            "20",
                            "25",
                            "30",
                            "35",
                            "40",
                            "45",
                            "50",
                            "55",
                          ].map((minute) => (
                            <SelectItem
                              key={minute}
                              value={minute}
                            >
                              {minute}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <div className="flex rounded-xl border border-slate-200 bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            setDepartureAmPm(
                              "AM"
                            )
                          }
                          className={`px-3 text-[9px] font-black ${
                            departureAmPm === "AM"
                              ? "bg-emerald-600 text-white"
                              : "text-slate-400"
                          }`}
                        >
                          AM
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setDepartureAmPm(
                              "PM"
                            )
                          }
                          className={`px-3 text-[9px] font-black ${
                            departureAmPm === "PM"
                              ? "bg-emerald-600 text-white"
                              : "text-slate-400"
                          }`}
                        >
                          PM
                        </button>
                      </div>
                    </div>

                    <Button
                      onClick={
                        handlePublishTrip
                      }
                      className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-widest"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Publish Trip
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RESULTS */}
          <div className="min-w-0">

            {result ? (
              <div className="space-y-6">

                {/* RESULT HEADER */}
                <div className="rounded-[2rem] bg-gradient-to-br from-emerald-700 via-teal-700 to-sky-700 p-6 md:p-8 text-white relative overflow-hidden">
                  <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-white/10 blur-2xl" />

                  <div className="relative">
                    <div className="flex items-center gap-2 mb-3">
                      <Leaf className="w-5 h-5" />

                      <span className="text-[9px] font-black uppercase tracking-[0.25em] text-white/70">
                        Your Journey Impact
                      </span>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
                      <div>
                        <h2 className="text-3xl md:text-4xl font-black">
                          {result.total_emissions_kg} kg
                        </h2>

                        <p className="text-sm text-white/70 mt-1">
                          Estimated CO₂ emissions
                        </p>
                      </div>

                      <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/10 px-4 py-3">
                        <TreePine className="w-5 h-5 text-emerald-200" />

                        <div>
                          <p className="text-lg font-black">
                            {result.trees_equivalent}
                          </p>

                          <p className="text-[8px] uppercase tracking-widest text-white/60 font-bold">
                            Tree equivalent
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* STAT CARDS */}
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">

                  <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all duration-300 hover:-translate-y-0.5">
                    <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                      Per Person
                    </p>

                    <p className="text-2xl font-black mt-2 text-slate-900">
                      {result.per_person_emissions_kg}
                    </p>

                    <p className="text-[9px] text-slate-400 mt-1">
                      kg CO₂
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all duration-300 hover:-translate-y-0.5">
                    <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                      Distance
                    </p>

                    <p className="text-2xl font-black mt-2 text-slate-900">
                      {result.distance_km}
                    </p>

                    <p className="text-[9px] text-slate-400 mt-1">
                      kilometers
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all duration-300 hover:-translate-y-0.5">
                    <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                      Passengers
                    </p>

                    <p className="text-2xl font-black mt-2 text-slate-900">
                      {passengers}
                    </p>

                    <p className="text-[9px] text-slate-400 mt-1">
                      travelers
                    </p>
                  </div>

                  {result.fuel_cost ? (
                    <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all duration-300 hover:-translate-y-0.5">
                      <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                        Est. Fuel
                      </p>

                      <p className="text-2xl font-black mt-2 text-slate-900">
                        ₹{result.fuel_cost}
                      </p>

                      <p className="text-[9px] text-slate-400 mt-1">
                        estimated cost
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all duration-300 hover:-translate-y-0.5">
                      <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                        Travel Mode
                      </p>

                      <p className="text-lg font-black mt-3 text-emerald-700 capitalize">
                        {vehicleType}
                      </p>

                      <p className="text-[9px] text-slate-400 mt-1">
                        selected mode
                      </p>
                    </div>
                  )}
                </div>

                {/* CHART */}
                <div className="rounded-[2rem] bg-white border border-slate-100 p-6 md:p-8 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400">
                        Comparison
                      </p>

                      <h3 className="text-xl font-black text-slate-800 mt-1">
                        Emissions by travel mode
                      </h3>
                    </div>

                    <div className="hidden sm:flex items-center gap-2 text-[9px] font-bold text-slate-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Your mode
                    </div>
                  </div>

                  <div className="h-[300px] w-full">
                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >
                      <BarChart
                        data={chartData}
                        margin={{
                          top: 10,
                          right: 10,
                          left: -20,
                          bottom: 0,
                        }}
                      >
                        <CartesianGrid
                          vertical={false}
                          stroke="#eef2f0"
                        />

                        <XAxis
                          dataKey="name"
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fontSize: 9,
                            fontWeight: 700,
                            fill: "#64748b",
                          }}
                        />

                        <YAxis hide />

                        <Tooltip
                          cursor={{
                            fill: "#f8fafc",
                          }}
                          contentStyle={{
                            backgroundColor:
                              "#ffffff",
                            borderRadius: "16px",
                            border:
                              "1px solid #e2e8f0",
                            boxShadow:
                              "0 10px 30px rgba(0,0,0,0.08)",
                          }}
                        />

                        <Bar
                          dataKey="emissions"
                          radius={[
                            8,
                            8,
                            8,
                            8,
                          ]}
                          barSize={34}
                          isAnimationActive={true}
                          animationDuration={1000}
                          animationEasing="ease-out"
                        >
                          {chartData.map(
                            (entry, index) => (
                              <Cell
                                key={index}
                                fill={
                                  entry.isSelected
                                    ? "#059669"
                                    : "#dce8e3"
                                }
                              />
                            )
                          )}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                {/* ECO SUGGESTIONS */}
                {result.eco_suggestions?.length >
                  0 && (
                  <div className="rounded-[2rem] bg-[#F1F8F4] border border-emerald-100 p-6 md:p-8">
                    <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-emerald-700" />
                      </div>

                      <div>
                        <p className="text-[8px] font-black uppercase tracking-[0.2em] text-emerald-600">
                          Smart Suggestions
                        </p>

                        <h3 className="text-xl font-black text-slate-800">
                          Make your next journey greener
                        </h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {result.eco_suggestions.map(
                        (suggestion, index) => (
                          <div
                            key={index}
                            className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all duration-300 hover:-translate-y-0.5"
                          >
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                                <Leaf className="w-4 h-4 text-emerald-600" />
                              </div>

                              <p className="text-xs leading-relaxed text-slate-600 font-medium">
                                {suggestion}
                              </p>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* PEER COMPARISON */}
                {result.peer_comparison && (
                  <div className="rounded-[2rem] bg-white border border-slate-100 p-6 md:p-8 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div>
                        <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400">
                          Your Community Position
                        </p>

                        <h3 className="text-xl font-black text-slate-800 mt-1">
                          How does your journey compare?
                        </h3>

                        <p className="text-xs text-slate-500 mt-2">
                          Compare your estimated footprint
                          with other journeys.
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-emerald-50 border border-emerald-100 px-5 py-4 text-center">
                          <p className="text-2xl font-black text-emerald-700">
                            #{result.peer_comparison.rank}
                          </p>

                          <p className="text-[8px] font-black uppercase tracking-widest text-emerald-600 mt-1">
                            Eco Rank
                          </p>
                        </div>

                        <div className="rounded-2xl bg-sky-50 border border-sky-100 px-5 py-4 text-center">
                          <p className="text-2xl font-black text-sky-700">
                            {result.peer_comparison.top_eco}
                          </p>

                          <p className="text-[8px] font-black uppercase tracking-widest text-sky-600 mt-1">
                            Top Eco
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* EMPTY RESULT STATE */
              <div className="min-h-[620px] rounded-[2rem] bg-white border border-slate-100 shadow-sm flex items-center justify-center p-8 relative overflow-hidden">
                <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-100/50 blur-3xl" />
                <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-sky-100/50 blur-3xl" />

                <div className="relative text-center max-w-md">
                  <div className="mx-auto w-24 h-24 rounded-[2rem] bg-gradient-to-br from-emerald-50 to-sky-50 border border-emerald-100 flex items-center justify-center mb-7">
                    <Leaf className="w-11 h-11 text-emerald-600" />
                  </div>

                  <p className="text-[9px] font-black uppercase tracking-[0.25em] text-emerald-600 mb-3">
                    Ready when you are
                  </p>

                  <h2 className="text-3xl font-black text-slate-900">
                    Discover your travel footprint
                  </h2>

                  <p className="text-sm text-slate-500 leading-relaxed mt-4">
                    Enter your travel details and let
                    TheesAI estimate the environmental
                    impact of your journey.
                  </p>

                  <div className="flex flex-wrap justify-center gap-3 mt-7">
                    <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-bold text-slate-500">
                      Choose a vehicle
                    </div>

                    <ArrowRight className="w-4 h-4 text-slate-300 mt-2.5" />

                    <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-bold text-slate-500">
                      Enter distance
                    </div>

                    <ArrowRight className="w-4 h-4 text-slate-300 mt-2.5" />

                    <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-100 text-[10px] font-bold text-emerald-700">
                      See impact
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* COMMUNITY CARPOOLS */}
        <section className="mt-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-emerald-600" />

                <span className="text-[9px] font-black uppercase tracking-[0.25em] text-emerald-600">
                  Travel Together
                </span>
              </div>

              <h2 className="text-3xl md:text-4xl font-black text-slate-900">
                Community Carpools
              </h2>

              <p className="text-sm text-slate-500 mt-2 max-w-xl">
                Share journeys, reduce emissions and
                make travel more connected.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full bg-white border border-slate-100 px-4 py-2.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />

              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                {filteredCarpools.length} Active Trips
              </span>
            </div>
          </div>

          {filteredCarpools.length === 0 ? (
            <div className="rounded-[2rem] border border-dashed border-slate-200 bg-white/70 p-12 text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 flex items-center justify-center mb-5">
                <Users className="w-7 h-7 text-emerald-600" />
              </div>

              <h3 className="text-xl font-black text-slate-800">
                No carpools available yet
              </h3>

              <p className="text-sm text-slate-500 mt-2">
                Be the first person to publish a shared
                journey.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {filteredCarpools.map((pool) => {
                const isDriver =
                  pool.driverId === currentUserId;

                const isPassenger =
                  pool.passengers?.some(
                    (passenger) =>
                      passenger.id ===
                      currentUserId
                  );

                const hasRequested =
                  pool.joinRequests?.some(
                    (request) =>
                      request.id ===
                      currentUserId
                  );

                const pendingRequests =
                  pool.joinRequests?.filter(
                    (request) =>
                      request.status ===
                      "pending"
                  ) || [];

                const vehicle =
                  VEHICLE_OPTIONS.find(
                    (item) =>
                      item.value ===
                      pool.vehicle
                  );

                const VehicleIcon =
                  vehicle?.icon || Car;

                const occupied =
                  pool.occupied || 1;

                const capacity =
                  pool.capacity || 1;

                const availableSeats = Math.max(
                  capacity - occupied,
                  0
                );

                return (
                  <div
                    key={pool.id}
                    className="group rounded-[2rem] bg-white border border-slate-100 shadow-sm hover:shadow-[0_20px_50px_-25px_rgba(15,23,42,0.25)] transition-all duration-300 overflow-hidden"
                  >
                    {/* TOP */}
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 flex items-center justify-center">
                            <VehicleIcon className="w-6 h-6 text-emerald-700" />
                          </div>

                          <div>
                            <p className="text-[8px] font-black uppercase tracking-[0.18em] text-slate-400">
                              {vehicle?.label ||
                                pool.vehicle ||
                                "Vehicle"}
                            </p>

                            <h3 className="font-black text-slate-800 mt-1">
                              {pool.driver ||
                                "Traveller"}
                            </h3>
                          </div>
                        </div>

                        {pool.isClosed ? (
                          <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-400 text-[8px] font-black uppercase tracking-widest">
                            Closed
                          </span>
                        ) : isDriver ? (
                          <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[8px] font-black uppercase tracking-widest">
                            Your Trip
                          </span>
                        ) : (
                          <span className="px-3 py-1.5 rounded-full bg-sky-50 text-sky-700 text-[8px] font-black uppercase tracking-widest">
                            Open
                          </span>
                        )}
                      </div>

                      {/* ROUTE */}
                      <div className="mt-7 rounded-2xl bg-slate-50 border border-slate-100 p-5">
                        <div className="flex gap-4">
                          <div className="flex flex-col items-center pt-1">
                            <div className="w-3 h-3 rounded-full border-[3px] border-emerald-500 bg-white" />

                            <div className="w-px h-9 border-l border-dashed border-slate-300" />

                            <div className="w-3 h-3 rounded-full bg-sky-500" />
                          </div>

                          <div className="flex-1 space-y-5">
                            <div>
                              <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                                From
                              </p>

                              <p className="text-sm font-black text-slate-800 mt-1">
                                {pool.source}
                              </p>
                            </div>

                            <div>
                              <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                                To
                              </p>

                              <p className="text-sm font-black text-slate-800 mt-1">
                                {pool.destination}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* META */}
                      <div className="grid grid-cols-3 gap-2 mt-4">
                        <div className="rounded-xl bg-[#F8FAF9] p-3">
                          <CalendarDays className="w-4 h-4 text-emerald-600 mb-2" />

                          <p className="text-[8px] text-slate-400 font-bold uppercase">
                            Date
                          </p>

                          <p className="text-[10px] font-black text-slate-700 mt-1 truncate">
                            {pool.departureDate ||
                              "—"}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#F8FAF9] p-3">
                          <Clock className="w-4 h-4 text-sky-600 mb-2" />

                          <p className="text-[8px] text-slate-400 font-bold uppercase">
                            Time
                          </p>

                          <p className="text-[10px] font-black text-slate-700 mt-1 truncate">
                            {pool.departure ||
                              "—"}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#F8FAF9] p-3">
                          <Users className="w-4 h-4 text-teal-600 mb-2" />

                          <p className="text-[8px] text-slate-400 font-bold uppercase">
                            Seats
                          </p>

                          <p className="text-[10px] font-black text-slate-700 mt-1">
                            {availableSeats} free
                          </p>
                        </div>
                      </div>

                      {/* DRIVER REQUESTS */}
                      {isDriver &&
                        pendingRequests.length >
                          0 && (
                          <div className="mt-5 rounded-2xl bg-amber-50 border border-amber-100 p-4">
                            <div className="flex items-center gap-2 mb-3">
                              <Bell className="w-4 h-4 text-amber-600" />

                              <p className="text-[9px] font-black uppercase tracking-widest text-amber-700">
                                Join Requests
                              </p>
                            </div>

                            <div className="space-y-2">
                              {pendingRequests.map(
                                (request) => (
                                  <div
                                    key={
                                      request.id
                                    }
                                    className="bg-white rounded-xl border border-amber-100 p-3"
                                  >
                                    <div className="flex items-center justify-between gap-3">
                                      <div>
                                        <p className="text-xs font-black text-slate-800">
                                          {
                                            request.name
                                          }
                                        </p>

                                        <p className="text-[9px] text-slate-400 mt-1">
                                          {
                                            request.seats
                                          }{" "}
                                          seat
                                          {request.seats >
                                          1
                                            ? "s"
                                            : ""}
                                        </p>
                                      </div>

                                      <div className="flex gap-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleRequestDecision(
                                              pool,
                                              request,
                                              true
                                            )
                                          }
                                          className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center hover:bg-emerald-200"
                                        >
                                          <CheckCircle className="w-4 h-4" />
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleRequestDecision(
                                              pool,
                                              request,
                                              false
                                            )
                                          }
                                          className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100"
                                        >
                                          <XCircle className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        )}

                      {/* PASSENGERS */}
                      {pool.passengers?.length >
                        0 && (
                        <div className="mt-5">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                              Travellers
                            </p>

                            <p className="text-[9px] font-bold text-slate-400">
                              {occupied}/{capacity}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {pool.passengers.map(
                              (
                                passenger
                              ) => (
                                <div
                                  key={
                                    passenger.id
                                  }
                                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-100"
                                >
                                  <div className="w-6 h-6 rounded-lg bg-emerald-200 flex items-center justify-center text-[9px] font-black text-emerald-800">
                                    {passenger.name
                                      ?.charAt(
                                        0
                                      )
                                      ?.toUpperCase() ||
                                      "?"}
                                  </div>

                                  <span className="text-[9px] font-bold text-emerald-800">
                                    {
                                      passenger.name
                                    }
                                  </span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* ACTION AREA */}
                    <div className="border-t border-slate-100 bg-[#FBFCFB] p-5">

                      {/* DRIVER */}
                      {isDriver ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <ShieldCheck className="w-4 h-4 text-emerald-600" />

                              <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                                You are the driver
                              </span>
                            </div>

                            {!pool.isClosed && (
                              <Button
                                onClick={() =>
                                  handleCloseTrip(
                                    pool.id
                                  )
                                }
                                variant="outline"
                                className="h-9 rounded-xl border-red-100 text-red-600 hover:bg-red-50 text-[9px] font-black uppercase tracking-widest"
                              >
                                Close Trip
                              </Button>
                            )}
                          </div>
                        </div>
                      ) : isPassenger ? (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-600" />

                            <span className="text-[10px] font-black text-emerald-700">
                              You are travelling on this trip
                            </span>
                          </div>

                          <Button
                            onClick={() =>
                              handleLeaveCarpool(
                                pool
                              )
                            }
                            variant="outline"
                            className="rounded-xl border-slate-200 text-slate-600 text-[9px] font-black uppercase tracking-widest"
                          >
                            Leave Trip
                          </Button>
                        </div>
                      ) : hasRequested ? (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-amber-500" />

                            <span className="text-[10px] font-black text-amber-700">
                              Join request pending
                            </span>
                          </div>

                          <Button
                            onClick={() =>
                              handleLeaveCarpool(
                                pool
                              )
                            }
                            variant="outline"
                            className="rounded-xl border-slate-200 text-slate-600 text-[9px] font-black uppercase tracking-widest"
                          >
                            Cancel Request
                          </Button>
                        </div>
                      ) : pool.isClosed ? (
                        <div className="flex items-center gap-2 text-slate-400">
                          <X className="w-4 h-4" />

                          <span className="text-[10px] font-black uppercase tracking-widest">
                            This trip is closed
                          </span>
                        </div>
                      ) : availableSeats <= 0 ? (
                        <div className="flex items-center gap-2 text-slate-400">
                          <Users className="w-4 h-4" />

                          <span className="text-[10px] font-black uppercase tracking-widest">
                            No seats available
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row gap-3">
                          <div className="relative sm:w-28">
                            <Input
                              type="number"
                              min="1"
                              max={availableSeats}
                              value={
                                requestSeats[
                                  pool.id
                                ] || "1"
                              }
                              onChange={(e) => {
                                let value =
                                  parseInt(
                                    e.target.value
                                  ) || 1;

                                if (
                                  value >
                                  availableSeats
                                ) {
                                  value =
                                    availableSeats;
                                }

                                if (value < 1) {
                                  value = 1;
                                }

                                setRequestSeats(
                                  (previous) => ({
                                    ...previous,
                                    [pool.id]:
                                      value.toString(),
                                  })
                                );
                              }}
                              className="h-11 rounded-xl border-slate-200 bg-white text-xs font-black"
                            />
                          </div>

                          <Button
                            onClick={() =>
                              handleRequestJoin(
                                pool
                              )
                            }
                            className="flex-1 h-11 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-[9px] font-black uppercase tracking-widest"
                          >
                            Request to Join
                            <ArrowRight className="w-4 h-4 ml-2" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* CHAT */}
                    {(isDriver || isPassenger) && (
                      <div className="border-t border-slate-100 p-5 bg-white">
                        <div className="flex items-center gap-2 mb-3">
                          <MessageCircle className="w-4 h-4 text-sky-600" />

                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                            Trip Chat
                          </p>
                        </div>

                        {pool.messages?.length >
                          0 && (
                          <div className="max-h-36 overflow-y-auto space-y-2 mb-3 pr-1">
                            {pool.messages.map(
                              (
                                message,
                                index
                              ) => (
                                <div
                                  key={index}
                                  className={`rounded-xl p-3 ${
                                    message.senderId ===
                                    currentUserId
                                      ? "bg-emerald-50 ml-6"
                                      : "bg-slate-50 mr-6"
                                  }`}
                                >
                                  <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                                    {
                                      message.senderName
                                    }
                                  </p>

                                  <p className="text-[10px] text-slate-600 font-medium mt-1">
                                    {
                                      message.text
                                    }
                                  </p>
                                </div>
                              )
                            )}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Input
                            value={
                              chatInputs[
                                pool.id
                              ] || ""
                            }
                            onChange={(e) =>
                              setChatInputs(
                                (previous) => ({
                                  ...previous,
                                  [pool.id]:
                                    e.target.value,
                                })
                              )
                            }
                            onKeyDown={(e) => {
                              if (
                                e.key ===
                                "Enter"
                              ) {
                                handleSendMessage(
                                  pool.id
                                );
                              }
                            }}
                            placeholder="Write a message..."
                            className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              handleSendMessage(
                                pool.id
                              )
                            }
                            className="w-10 h-10 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white flex items-center justify-center transition-colors"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ALTERNATIVE METRICS */}
        <section className="mt-20">
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <Navigation className="w-4 h-4 text-sky-600" />

              <span className="text-[9px] font-black uppercase tracking-[0.25em] text-sky-600">
                Explore Your Impact
              </span>
            </div>

            <h2 className="text-3xl md:text-4xl font-black text-slate-900">
              More ways to understand your journey
            </h2>

            <p className="text-sm text-slate-500 mt-2 max-w-2xl">
              Explore alternative travel modes and see
              how different choices can change your
              environmental footprint.
            </p>
          </div>

          <div className="rounded-[2rem] bg-white border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-5 md:p-8">
              <CarbonEmissionComparison
                result={result}
                vehicleType={vehicleType}
                distance={parseFloat(distance) || 0}
              />
            </div>
          </div>
        </section>
        {/* BOTTOM CTA */}
        <section className="mt-20">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-emerald-700 via-teal-700 to-sky-700 p-8 md:p-12 text-white">
            <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -left-24 -bottom-24 w-80 h-80 rounded-full bg-emerald-300/10 blur-3xl" />

            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 mb-4">
                  <Leaf className="w-5 h-5 text-emerald-200" />

                  <span className="text-[9px] font-black uppercase tracking-[0.25em] text-white/60">
                    Every Journey Matters
                  </span>
                </div>

                <h2 className="text-3xl md:text-5xl font-black tracking-tight">
                  Small travel choices can create a
                  lighter future.
                </h2>

                <p className="text-sm md:text-base text-white/70 mt-4 max-w-xl leading-relaxed">
                  Use TheesAI to make more informed
                  travel decisions, connect with fellow
                  travellers and explore greener
                  alternatives.
                </p>
              </div>

              <div className="shrink-0">
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-[2rem] bg-white/10 border border-white/10 flex items-center justify-center backdrop-blur">
                  <TreePine className="w-12 h-12 md:w-16 md:h-16 text-emerald-100" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER NOTE */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-10 px-2">
          <p className="text-[9px] font-bold text-slate-400">
            TheesAI • Smart Journey Assistant
          </p>

          <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            Travel smarter • Travel responsibly
          </div>
        </div>
      </main>
    </div>
  );
}
                    