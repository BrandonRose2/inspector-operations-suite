import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  Check, Printer, RefreshCw, Plus, Trash2, Calendar, Building, Hash, 
  Flame, Droplets, Zap, ShieldAlert, Paintbrush, ShieldCheck, HelpCircle, 
  Sparkles, Save, FileText, Menu, X, CheckSquare, PlusCircle, User, Clock, CheckCircle2
} from "lucide-react";

interface ChecklistItem {
  id: string;
  text: string;
  strongPrefix?: string;
  isCustom?: boolean;
  category?: "fire" | "plumbing" | "electric" | "paint" | "structural" | "general" | "clean" | "hvac" | "lock";
}

interface InspectionRecord {
  id: string;
  building: string;
  unit: string;
  managerName: string;
  customItems: ChecklistItem[];
  checkedTimestamps: Record<string, string>; // Maps itemId -> "Timestamp by ManagerName"
  makeReadyStatus: Record<string, "OK" | "RR" | "CLEAN" | "">; // Maps itemId -> status for Page 2
  preMoveOutStatus: Record<string, { needed: string; date: string; vendor: string; comments: string }>; // For Page 3
  lastUpdated: string;
}

// Official Apartment Corp Property Directory
const PROPERTIES_DIRECTORY = [
  { name: "Colonial Estates Apts (Thibodaux)", units: 107 },
  { name: "Gates On Manhattan Apts", units: 276 },
  { name: "Ruby Diamond Homes", units: 73 },
  { name: "Star Homes", units: 48 },
  { name: "River Pointe Apartments", units: 160 },
  { name: "Howell Place", units: 48 },
  { name: "Pelican Bay", units: 152 },
  { name: "Pirates Bend", units: 48 },
  { name: "Marrero 3", units: 173 },
  { name: "Yorkshire", units: 86 },
  { name: "Windsor Village", units: 48 },
  { name: "Arbor Crest Apts", units: 120 },
  { name: "Bayou Pointe", units: 60 },
  { name: "North Pointe", units: 27 },
  { name: "Village Green Apts", units: 64 }
];

export default function Home() {
  // ── Tab Management ──
  const [activeTab, setActiveRecordTab] = useState<"hqs" | "make_ready" | "pre_move_out">("hqs");

  // ── State for multiple records sidebar ──
  const [records, setInspectionRecords] = useState<InspectionRecord[]>(() => {
    try {
      const saved = localStorage.getItem("hqs_all_records_v2");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load records list:", e);
      return [];
    }
  });

  const [activeRecordId, setActiveRecordId] = useState<string>(() => {
    return localStorage.getItem("hqs_active_record_id_v2") || "default";
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ── State of Active Inspection ──
  const [building, setBuilding] = useState(PROPERTIES_DIRECTORY[0].name);
  const [unit, setUnit] = useState("1");
  const [managerName, setManagerName] = useState("");
  const [customItems, setCustomItems] = useState<ChecklistItem[]>([]);
  const [checkedTimestamps, setCheckedTimestamps] = useState<Record<string, string>>({});
  const [makeReadyStatus, setMakeReadyStatus] = useState<Record<string, "OK" | "RR" | "CLEAN" | "">>({});
  const [preMoveOutStatus, setPreMoveOutStatus] = useState<Record<string, { needed: string; date: string; vendor: string; comments: string }>>({});
  const [newCustomText, setNewCustomText] = useState("");

  // Auto-generate unit numbers dropdown list based on selected building
  const activeBuildingConfig = PROPERTIES_DIRECTORY.find(p => p.name === building) || PROPERTIES_DIRECTORY[0];
  const unitOptions = Array.from({ length: activeBuildingConfig.units }, (_, i) => String(i + 1));

  // ── Synthesize Uplifting "Breath of Fresh Air" Chime Sound ──
  const playUpliftingChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const now = audioCtx.currentTime;

      // Primary crystal chime (higher pitch)
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(880, now); // A5 note
      osc1.frequency.exponentialRampToValueAtTime(1320, now + 0.15); // Swells upward beautifully
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(0.12, now + 0.05); // Smooth attack swell
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.4); // Elegant lingering decay

      // Harmony chime (softer, lower pitch)
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(554.37, now); // C#5 note (forming a major third harmony)
      osc2.frequency.exponentialRampToValueAtTime(880, now + 0.2);
      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(0.08, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5); // Fades slightly slower

      // Connect nodes
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);

      // Start & Stop
      osc1.start(now);
      osc1.stop(now + 0.45);
      osc2.start(now);
      osc2.stop(now + 0.55);
    } catch (e) {
      console.warn("AudioContext blocked or failed to load:", e);
    }
  };

  // ── Load Active Record ──
  useEffect(() => {
    if (activeRecordId === "default") {
      setBuilding(localStorage.getItem("hqs_building_v2") || PROPERTIES_DIRECTORY[0].name);
      setUnit(localStorage.getItem("hqs_unit_v2") || "1");
      setManagerName(localStorage.getItem("hqs_manager_name_v2") || "");
      try {
        const savedCustom = localStorage.getItem("hqs_custom_items_v2");
        setCustomItems(savedCustom ? JSON.parse(savedCustom) : []);
        const savedChecked = localStorage.getItem("hqs_checked_timestamps_v2");
        setCheckedTimestamps(savedChecked ? JSON.parse(savedChecked) : {});
        const savedMakeReady = localStorage.getItem("hqs_makeready_status_v2");
        setMakeReadyStatus(savedMakeReady ? JSON.parse(savedMakeReady) : {});
        const savedPreMoveOut = localStorage.getItem("hqs_premoveout_status_v2");
        setPreMoveOutStatus(savedPreMoveOut ? JSON.parse(savedPreMoveOut) : {});
      } catch (e) {
        console.error("Error loading default record:", e);
      }
    } else {
      const active = records.find(r => r.id === activeRecordId);
      if (active) {
        setBuilding(active.building);
        setUnit(active.unit);
        setManagerName(active.managerName || "");
        setCustomItems(active.customItems || []);
        setCheckedTimestamps(active.checkedTimestamps || {});
        setMakeReadyStatus(active.makeReadyStatus || {});
        setPreMoveOutStatus(active.preMoveOutStatus || {});
      }
    }
  }, [activeRecordId]);

  // ── Auto-Save Active Record to LocalStorage ──
  useEffect(() => {
    if (activeRecordId === "default") {
      localStorage.setItem("hqs_building_v2", building);
      localStorage.setItem("hqs_unit_v2", unit);
      localStorage.setItem("hqs_manager_name_v2", managerName);
      localStorage.setItem("hqs_custom_items_v2", JSON.stringify(customItems));
      localStorage.setItem("hqs_checked_timestamps_v2", JSON.stringify(checkedTimestamps));
      localStorage.setItem("hqs_makeready_status_v2", JSON.stringify(makeReadyStatus));
      localStorage.setItem("hqs_premoveout_status_v2", JSON.stringify(preMoveOutStatus));
    } else {
      setInspectionRecords(prev => {
        const updated = prev.map(r => {
          if (r.id === activeRecordId) {
            return {
              ...r,
              building,
              unit,
              managerName,
              customItems,
              checkedTimestamps,
              makeReadyStatus,
              preMoveOutStatus,
              lastUpdated: new Date().toLocaleString()
            };
          }
          return r;
        });
        localStorage.setItem("hqs_all_records_v2", JSON.stringify(updated));
        return updated;
      });
    }
  }, [building, unit, managerName, customItems, checkedTimestamps, makeReadyStatus, preMoveOutStatus, activeRecordId]);

  // Save records list
  useEffect(() => {
    localStorage.setItem("hqs_all_records_v2", JSON.stringify(records));
  }, [records]);

  // Save active record ID
  useEffect(() => {
    localStorage.setItem("hqs_active_record_id_v2", activeRecordId);
  }, [activeRecordId]);

  // ── Actions ──
  
  const toggleItem = (id: string) => {
    setCheckedTimestamps((prev) => {
      const updated = { ...prev };
      if (updated[id]) {
        delete updated[id];
      } else {
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + " " + now.toLocaleDateString();
        const byWho = managerName.trim() ? ` by Manager ${managerName.trim()}` : "";
        updated[id] = `${timeStr}${byWho}`;
        playUpliftingChime();
      }
      return updated;
    });
  };

  const handleMakeReadyStatus = (itemId: string, status: "OK" | "RR" | "CLEAN") => {
    setMakeReadyStatus((prev) => {
      const updated = { ...prev };
      const current = updated[itemId];
      
      if (current === status) {
        updated[itemId] = ""; // Toggle off
      } else {
        updated[itemId] = status;
        
        // Save timestamp when any option is successfully selected
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + " " + now.toLocaleDateString();
        const byWho = managerName.trim() ? ` by Manager ${managerName.trim()}` : "";
        
        setCheckedTimestamps(prevTimestamps => ({
          ...prevTimestamps,
          [itemId]: `Status [${status}] set at ${timeStr}${byWho}`
        }));

        playUpliftingChime();
      }
      return updated;
    });
  };

  const handlePreMoveOutChange = (itemId: string, field: "needed" | "date" | "vendor" | "comments", value: string) => {
    setPreMoveOutStatus((prev) => {
      const updated = { ...prev };
      const current = updated[itemId] || { needed: "", date: "", vendor: "", comments: "" };
      
      updated[itemId] = {
        ...current,
        [field]: value
      };

      // Auto-timestamp if work needed is selected or comments are typed
      if (field === "needed" && value !== "") {
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + " " + now.toLocaleDateString();
        const byWho = managerName.trim() ? ` by Manager ${managerName.trim()}` : "";
        
        setCheckedTimestamps(prevTimestamps => ({
          ...prevTimestamps,
          [itemId]: `Logged [${value}] at ${timeStr}${byWho}`
        }));
        
        playUpliftingChime();
      }

      return updated;
    });
  };

  const addCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomText.trim()) return;
    const newItem: ChecklistItem = {
      id: `custom_${Date.now()}`,
      text: newCustomText.trim(),
      isCustom: true,
      category: "general"
    };
    setCustomItems((prev) => [...prev, newItem]);
    setNewCustomText("");
  };

  const removeCustomItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomItems((prev) => prev.filter((item) => item.id !== id));
    setCheckedTimestamps((prev) => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  const createNewRecord = () => {
    const newId = `record_${Date.now()}`;
    const newRecord: InspectionRecord = {
      id: newId,
      building: PROPERTIES_DIRECTORY[0].name,
      unit: "1",
      managerName: managerName,
      customItems: [],
      checkedTimestamps: {},
      makeReadyStatus: {},
      preMoveOutStatus: {},
      lastUpdated: new Date().toLocaleString()
    };
    setInspectionRecords(prev => [newRecord, ...prev]);
    setActiveRecordId(newId);
    setSidebarOpen(false);
  };

  const deleteRecord = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this entire inspection record?")) {
      setInspectionRecords(prev => prev.filter(r => r.id !== id));
      if (activeRecordId === id) {
        setActiveRecordId("default");
      }
    }
  };

  const resetAll = () => {
    if (window.confirm("Are you sure you want to reset this checklist progress, custom items, and unit details?")) {
      setBuilding(PROPERTIES_DIRECTORY[0].name);
      setUnit("1");
      setCustomItems([]);
      setCheckedTimestamps({});
      setMakeReadyStatus({});
      setPreMoveOutStatus({});
    }
  };

  // ── Category Icon Mapper ──
  const getCategoryIcon = (category?: string) => {
    switch (category) {
      case "fire":
        return <Flame className="h-4 w-4 text-red-400" />;
      case "plumbing":
        return <Droplets className="h-4 w-4 text-blue-400" />;
      case "electric":
        return <Zap className="h-4 w-4 text-amber-400" />;
      case "paint":
        return <Paintbrush className="h-4 w-4 text-purple-400" />;
      case "structural":
        return <ShieldCheck className="h-4 w-4 text-emerald-400" />;
      case "lock":
        return <ShieldAlert className="h-4 w-4 text-rose-400" />;
      default:
        return <HelpCircle className="h-4 w-4 text-slate-400" />;
    }
  };

  // ── PAGE 1: HQS Checklist Data ──
  const hqsEmergencyItems: ChecklistItem[] = [
    { id: "e1", strongPrefix: "Smoke Detectors:", text: "Inoperable (including missing or bad batteries), missing or removed smoke detectors.", category: "fire" },
    { id: "e2", strongPrefix: "Utilities:", text: "Gas, Electric and/or Water not in Service.", category: "electric" },
    { id: "e3", strongPrefix: "Major Plumbing Leaks or Flooding.", text: "", category: "plumbing" },
    { id: "e4", strongPrefix: "Egress & Emergency Exit:", text: "Ensure all hallways, doors, and pathways are completely free of blockages to guarantee safe, unobstructed exit from the unit in an emergency.", category: "structural" },
  ];

  const hqsNonEmergencyItems: ChecklistItem[] = [
    { id: "ne1", text: "Deteriorating paint surfaces (peeling, chipping, cracked, water damaged, etc.) or stained, cracked or buckling ceilings (interior or exterior).", category: "paint" },
    { id: "ne2", text: "Loose handrails (interior or exterior).", category: "structural" },
    { id: "ne3", text: "Absence of a handrail where there are four or more consecutive steps (interior or exterior).", category: "structural" },
    { id: "ne4", text: "Absent or non-secured railings around a porch or balcony, which is 30 inches or more above the ground.", category: "structural" },
    { id: "ne5", text: "Messy yards, grass not cut, trash, or other debris left on site or in the interior of the unit.", category: "general" },
    { id: "ne6", text: "Infestation of roaches, rodents, bed bugs, or other insects.", category: "general" },
    { id: "ne7", text: "Tuckpointing needed in foundation walls or other opening requiring caulking or sealing.", category: "structural" },
    { id: "ne8", text: "Deficient door weather-stripping allowing unacceptable air infiltration in unit.", category: "structural" },
    { id: "ne9", text: "Broken or cracked windows or torn screens (lower level only).", category: "structural" },
    { id: "ne10", text: "Inoperable window (will not open or fully close).", category: "structural" },
    { id: "ne11", text: "Windows without locks.", category: "structural" },
    { id: "ne12", text: "Loose light fixtures, missing globes, missing or blown light bulbs and non-operative switches.", category: "electric" },
    { id: "ne13", text: "Tripping hazards, such as torn carpet, vinyl, etc.", category: "structural" },
    { id: "ne14", strongPrefix: "Kitchen:", text: "Dirty stove burners or burners do not light on command.", category: "general" },
    { id: "ne15", text: "Gaps or unsealed openings beneath kitchen sinks or bathroom vanity sinks.", category: "plumbing" },
    { id: "ne16", text: "Plumbing problems including leaks, broken or dripping faucets and running toilets.", category: "plumbing" },
    { id: "ne17", text: "Loose toilets.", category: "plumbing" },
    { id: "ne18", text: "No operable window or air ventilation fan in the bathroom.", category: "general" },
    { id: "ne19", text: "Loose electrical outlets, broken or missing outlet covers or electric wire connections not enclosed in junction boxes.", category: "electric" },
    { id: "ne20", text: "Gaps in electrical fittings & circuit breaker boxes.", category: "electric" },
    { id: "ne21", text: "Furnace or water heater flues not properly aligned and sealed at chimney.", category: "structural" },
    { id: "ne22", text: "Slope of flue on water heater and furnace to ensure proper drafting and ventilation.", category: "structural" },
    { id: "ne23", text: "Dirty furnace filter.", category: "general" },
    { id: "ne24", text: "Water heater discharge line leaking, missing, or not terminating approximately 6 inches from the floor.", category: "plumbing" },
  ];

  // ── PAGE 2: Make Ready Checklist Data ──
  const makeReadyItems = [
    { id: "mr1", category: "structural", title: "Approach to Apartment/Entryway", items: ["Sidewalks", "Apartment # Sign", "Threshold/Weather stripping", "Front Door", "Exterior Lights"] },
    { id: "mr2", category: "electric", title: "Foyer", items: ["Ceiling light fixture working and clean"] },
    { id: "mr3", category: "structural", title: "Bedroom 1", items: ["Light Fixtures", "Walls and Ceilings", "Flooring", "Carpet", "Outlets/including cable and phone", "Light Switches (clean and dust free)", "Windows/window sills/no condensation or fogging of windows", "Window Screens", "Blinds", "Baseboards/Cove base", "Door Stops/Hinge/Closers", "Ceiling Fans", "Interior Doors/Folding Doors"] },
    { id: "mr4", category: "structural", title: "Bedroom 2 & 3", items: ["Light Fixtures", "Walls and Ceilings", "Flooring", "Carpet", "Outlets/including cable and phone", "Light Switches (clean and dust free)", "Windows/window sills/no condensation or fogging of windows", "Window Screens", "Blinds", "Baseboards/Cove base", "Door Stops/Hinge/Closers", "Interior Doors/Folding Doors", "Carport Roofs", "Light fixture", "Deck Surface - not cracked", "Railings secure/paint not chipped", "Exterior Paint"] },
    { id: "mr5", category: "plumbing", title: "Laundry", items: ["Hoses/water supply shut off handles operable", "Dryer Vent clean out"] },
    { id: "mr6", category: "structural", title: "Closets", items: ["Shelving", "Closet rods/racks"] },
    { id: "mr7", category: "general", title: "Trash out Apartment Home", items: ["Remove trash and items from each room - reference SOP 4905"] },
    { id: "mr8", category: "general", title: "Kitchen", items: ["Refrigerator - door gasket sealed", "Refrigerator - setting at 1", "Refrigerator grills/light/coils clean", "Icemaker", "Dishwasher (secured to cabinet)", "Disposer", "Range Top", "Range Elements", "Drip Pans", "Oven (anti-tip brackets installed)", "Microwave", "Vent Hood", "Counter Tops", "Cabinets", "Drawers", "Sink", "Supply lines", "Vegetable sprayer", "Splash guard/disposal side", "Faucets/Aerator/ Handles", "GFCI'S"] },
    { id: "mr9", category: "plumbing", title: "Caulking", items: ["Sink stoppers/basket strainers"] },
    { id: "mr10", category: "plumbing", title: "Bathrooms", items: ["Sinks", "Sinks Faucets", "Sink Pop-Ups", "Handles and Index Buttons", "P-Trap", "Angle Stop", "Supply lines(no leaks - fill sink)", "Bath/Shower surround or shower door", "Bath/Shower Faucets", "Showerheads", "Escutcheons", "Tub Drains", "Toilets", "Toilet Seats (caps and bolt covers in place)", "Supply Lines (tightened)", "Mirrors /Clips (no peeling edges)", "Countertops (no damage below laminate)", "Cabinets/Drawers", "Medicine Cabinet", "Shelving", "Bath Hardware", "GFCIs", "Caulking", "Exhaust Fan (clean and operable)"] },
    { id: "mr11", category: "general", title: "Living Room", items: ["Outlets", "Blinds"] },
    { id: "mr12", category: "plumbing", title: "Mechanical Room/Closet", items: ["Water Heater Temp", "Water Heater Leaks - check connections", "Water Heater pressure relief valve -18\" from floor", "Water Lines", "Drain Lines", "Enclosure/Closet", "Venting"] },
    { id: "mr13", category: "hvac", title: "HVAC", items: ["Operation", "Air Circulation", "Thermostat/calibrate", "Check/Clean Evaporator Coil", "Condensate Pan", "Check/Clean Condenser Coil", "Condenser Fan Motor", "Furnace", "Check/Clean Baseboard Heaters", "Check/Clean Wall Heater", "Check/Clean all vents/registers", "Change Filters"] },
    { id: "mr14", category: "lock", title: "Safety/Lock/Key", items: ["Peephole (160°) (clear)", "Passage Set", "Strike Plate (3\" screws)", "Window Latches", "Sliding Door Latches", "Sliding Door Pin", "Smoke Detectors", "Change/Rekey Lock (works smoothly)", "Attic access panels locked", "Mail box locks and keys (works smoothly)"] },
    { id: "mr15", category: "paint", title: "Moisture & AMG", items: ["Inspect for Moisture & AMG", "If found, follow the \"SOP\": 4155 - Mold Prevention and Detection"] },
    { id: "mr16", category: "general", title: "Before Leaving Apartment", items: ["Add Enzymes to Drains", "Close Blinds/Turn Off Lights", "Set winter temperature to 68°-73°F", "Set summer temperature to 78°F", "Lock All Windows and Doors"] }
  ];

  // ── PAGE 3: Pre-Move-Out/Scheduling Inspection Data ──
  const preMoveOutItems = [
    { id: "pmo1", label: "Paint", desc: "Touch-up / Complete Paint + Ceilings" },
    { id: "pmo2", label: "Clean", desc: "Deep Clean (Include Comments)" },
    { id: "pmo3", label: "Carpet", desc: "Repair / Replace / Stains" },
    { id: "pmo4", label: "Vinyl/Tile", desc: "Repair / Replace" },
    { id: "pmo5", label: "Blinds", desc: "Full / Partial" },
    { id: "pmo6", label: "Appliances", desc: "Repair / Replace (Specify details)" },
    { id: "pmo7", label: "Approach", desc: "Apartment entrance condition" },
    { id: "pmo8", label: "Entry", desc: "Door, lock, and entryway flooring" },
    { id: "pmo9", label: "Living Room", desc: "Walls, outlets, flooring, blinds" },
    { id: "pmo10", label: "Patio/Balcony", desc: "Railings, screen door, deck surface" },
    { id: "pmo11", label: "Kitchen", desc: "Cabinets, sink, range, counters" },
    { id: "pmo12", label: "Bathrooms", desc: "Vanity, caulking, toilet, tub, vent" },
    { id: "pmo13", label: "Bedrooms", desc: "Closets, doors, windows, carpets" },
    { id: "pmo14", label: "Closets", desc: "Shelving, rods, cleanliness" },
    { id: "pmo15", label: "Mechanical Room/Closet", desc: "Water heater flues, lines, leaks" },
    { id: "pmo16", label: "HVAC", desc: "Operation, filters, registers" },
    { id: "pmo17", label: "Pest Control", desc: "Signs of insect or rodent infestation" },
    { id: "pmo18", label: "OTHER", desc: "Any miscellaneous items" }
  ];

  // ── Total completed calculations across all lists ──
  const totalItemsCount = 
    activeTab === "hqs" ? (hqsEmergencyItems.length + hqsNonEmergencyItems.length + customItems.length) :
    activeTab === "make_ready" ? makeReadyItems.reduce((acc, cat) => acc + cat.items.length, 0) :
    preMoveOutItems.length;

  const completedItemsCount = 
    activeTab === "hqs" ? Object.keys(checkedTimestamps).filter(k => k.startsWith("e") || k.startsWith("ne") || k.startsWith("custom")).length :
    activeTab === "make_ready" ? Object.keys(makeReadyStatus).filter(k => makeReadyStatus[k] !== "").length :
    Object.keys(preMoveOutStatus).filter(k => preMoveOutStatus[k]?.needed !== "").length;

  const progressPercent = totalItemsCount > 0 ? Math.round((completedItemsCount / totalItemsCount) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#0d1f3c] to-[#0f2550] text-[#cdd8f0] flex print:bg-white print:text-black print:block">
      
      {/* ── Sidebar for Inspection Records ── */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#081222] border-r border-white/10 p-5 flex flex-col gap-4 transform transition-transform duration-300 print:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 md:static md:h-screen md:flex-shrink-0`}
      >
        <div className="flex justify-between items-center pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-400" />
            <span className="font-bold text-sm tracking-wider uppercase text-white">Inspections List</span>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setSidebarOpen(false)} 
            className="md:hidden text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <Button 
          onClick={createNewRecord}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center gap-2 text-xs font-semibold py-2.5 rounded-lg shadow-lg shadow-blue-900/30"
        >
          <PlusCircle className="h-4 w-4" />
          New Inspection
        </Button>

        <div className="flex-grow overflow-y-auto flex flex-col gap-2 pr-1">
          <div 
            onClick={() => { setActiveRecordId("default"); setSidebarOpen(false); }}
            className={`p-3 rounded-lg border cursor-pointer transition-all ${
              activeRecordId === "default" 
                ? "bg-blue-600/15 border-blue-400/40 text-white" 
                : "bg-slate-950/20 border-white/5 text-slate-400 hover:bg-white/5"
            }`}
          >
            <div className="font-semibold text-xs truncate">
              {building || "Active Inspection"}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              Unit: {unit || "Not Specified"}
            </div>
          </div>

          {records.map((r) => (
            <div 
              key={r.id}
              onClick={() => { setActiveRecordId(r.id); setSidebarOpen(false); }}
              className={`p-3 rounded-lg border cursor-pointer relative group transition-all ${
                activeRecordId === r.id 
                  ? "bg-blue-600/15 border-blue-400/40 text-white" 
                  : "bg-slate-950/20 border-white/5 text-slate-400 hover:bg-white/5"
              }`}
            >
              <div className="font-semibold text-xs truncate pr-6">
                {r.building || "Unnamed Building"}
              </div>
              <div className="text-[10px] text-slate-500 mt-1 flex justify-between">
                <span>Unit: {r.unit || "N/A"}</span>
                <span>{Object.keys(r.checkedTimestamps).length} logs</span>
              </div>
              <button 
                onClick={(e) => deleteRecord(r.id, e)}
                className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 p-1 rounded transition-opacity"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="text-[10px] text-slate-500 text-center border-t border-white/10 pt-4">
          &copy; ApartmentCorp Inspector Suite
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div className="flex-grow min-h-screen overflow-y-auto px-4 py-8 sm:py-12 print:p-0">
        
        {/* Mobile Header bar */}
        <div className="max-w-[820px] mx-auto flex items-center justify-between mb-6 md:hidden print:hidden">
          <Button 
            onClick={() => setSidebarOpen(true)}
            className="bg-slate-900/50 border border-white/10 text-slate-300 hover:text-white px-3 py-1.5 flex items-center gap-1.5 text-xs"
          >
            <Menu className="h-4 w-4" />
            Inspections
          </Button>
          <div className="text-xs text-blue-300/80 font-bold">
            Unit: {unit || "N/A"}
          </div>
        </div>

        {/* ── Header ── */}
        <header className="text-center mb-8 print:mb-6">
          <a
            href="https://www.apartmentcorp.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block transition-all duration-300 hover:scale-105 hover:drop-shadow-[0_0_18px_rgba(100,160,255,0.55)] print:pointer-events-none"
          >
            <img
              src="/manus-storage/AptCorpShimmer_refined_e40dbe01.gif"
              alt="ApartmentCorp"
              className="h-20 sm:h-24 w-auto filter drop-shadow-[0_2px_10px_rgba(255,255,255,0.15)] drop-shadow-[0_8px_24px_rgba(0,0,0,0.7)] print:h-[65pt] print:grayscale print:contrast-125"
            />
          </a>
          <h1 className="mt-4 text-xl sm:text-2xl font-bold tracking-wider uppercase text-[#e8f0ff] drop-shadow-[0_2px_12px_rgba(50,120,255,0.4)] print:text-black print:shadow-none print:text-[14pt] print:mt-4">
            Inspector Operations Suite
          </h1>
          <div className="w-16 h-[3px] bg-gradient-to-r from-blue-600 via-blue-400 to-blue-600 rounded-full mx-auto mt-3 print:bg-blue-700 print:w-[50pt] print:h-[2px]" />
        </header>

        {/* ── Three-Button Tab Navigation (Page Titles) ── */}
        <div className="max-w-[820px] mx-auto mb-6 flex flex-col sm:flex-row gap-2 bg-slate-950/45 border border-white/8 p-1.5 rounded-xl print:hidden">
          <button
            onClick={() => setActiveRecordTab("hqs")}
            className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-150 ${
              activeTab === "hqs" 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-950/40" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            HQS Fail Inspections Checklist
          </button>
          <button
            onClick={() => setActiveRecordTab("make_ready")}
            className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-150 ${
              activeTab === "make_ready" 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-950/40" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            Make Ready Checklist
          </button>
          <button
            onClick={() => setActiveRecordTab("pre_move_out")}
            className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-150 ${
              activeTab === "pre_move_out" 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-950/40" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            Pre-Move-Out/Scheduling Inspection
          </button>
        </div>

        {/* ── Action Buttons (Top Bar) ── */}
        <div className="max-w-[820px] mx-auto mb-5 flex justify-between items-center gap-3 print:hidden">
          <div className="text-[10px] sm:text-xs text-blue-300/50 font-medium">
            Progress is automatically saved as you click
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={resetAll}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] border-red-500/30 hover:border-red-500/60 text-red-300 hover:text-white bg-red-950/10 hover:bg-red-900/20 transition-all"
            >
              <RefreshCw className="h-3 w-3" />
              Reset Record
            </Button>
            <Button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-400/45 bg-blue-600/18 text-blue-300 hover:bg-blue-600/32 hover:border-blue-400 hover:shadow-[0_0_14px_rgba(96,165,250,0.25)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 font-semibold text-[11px]"
            >
              <Printer className="h-3 w-3" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* ── Card Wrapper ── */}
        <main className="max-w-[820px] mx-auto bg-white/4 border border-white/9 rounded-2xl p-5 sm:p-8 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.5)] inset-shadow-[0_1px_0_rgba(255,255,255,0.08)] print:bg-white print:border print:border-gray-300 print:rounded-lg print:shadow-none print:p-6">
          
          {/* Print Metadata Display (Only shown on PDF print) */}
          <div className="hidden print:block mb-6 pb-4 border-b border-gray-300">
            <table className="w-full text-[10pt]">
              <tbody>
                <tr>
                  <td className="font-bold py-1 w-1/3">Building / Address:</td>
                  <td className="py-1 border-b border-gray-200">{building}</td>
                </tr>
                <tr>
                  <td className="font-bold py-1">Unit Number:</td>
                  <td className="py-1 border-b border-gray-200">{unit}</td>
                </tr>
                <tr>
                  <td className="font-bold py-1">Inspector / Manager Name:</td>
                  <td className="py-1 border-b border-gray-200">{managerName || "_________________"}</td>
                </tr>
                <tr>
                  <td className="font-bold py-1">Inspection Type:</td>
                  <td className="py-1 border-b border-gray-200">
                    {activeTab === "hqs" ? "HQS Fail Inspections Checklist" :
                     activeTab === "make_ready" ? "Make Ready Checklist" :
                     "Pre-Move-Out/Scheduling Inspection"}
                  </td>
                </tr>
                <tr>
                  <td className="font-bold py-1">Progress:</td>
                  <td className="py-1 border-b border-gray-200">{completedItemsCount} / {totalItemsCount} Completed ({progressPercent}%)</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* ── Metadata / Location Inputs with Building & Unit Dropdowns ── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6 pb-5 border-b border-white/8 print:hidden">
            <div className="relative">
              <label className="block text-[9px] font-bold uppercase tracking-wider text-blue-300/70 mb-1">
                Select Building
              </label>
              <div className="relative">
                <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-400/60" />
                <select
                  value={building}
                  onChange={(e) => {
                    setBuilding(e.target.value);
                    setUnit("1"); // Reset unit selection when building changes
                  }}
                  className="w-full pl-9 pr-4 py-2 bg-slate-950/60 border border-white/8 rounded-lg text-xs text-white focus:outline-none focus:border-blue-400/60 transition-all appearance-none cursor-pointer"
                >
                  {PROPERTIES_DIRECTORY.map((p) => (
                    <option key={p.name} value={p.name} className="bg-slate-950 text-white">
                      {p.name} ({p.units} Units)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="relative">
              <label className="block text-[9px] font-bold uppercase tracking-wider text-blue-300/70 mb-1">
                Select Unit Number
              </label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-400/60" />
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-950/60 border border-white/8 rounded-lg text-xs text-white focus:outline-none focus:border-blue-400/60 transition-all appearance-none cursor-pointer"
                >
                  {unitOptions.map((opt) => (
                    <option key={opt} value={opt} className="bg-slate-950 text-white">
                      Unit {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="relative">
              <label className="block text-[9px] font-bold uppercase tracking-wider text-blue-300/70 mb-1">
                Inspector / Manager Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-400/60" />
                <input
                  type="text"
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                  placeholder="e.g. Brandon Rose"
                  className="w-full pl-9 pr-4 py-1.5 bg-slate-950/40 border border-white/8 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all"
                />
              </div>
            </div>
          </div>

          {/* ── Sleek Progress Bar ── */}
          <div className="mb-6 bg-slate-950/30 border border-white/5 rounded-xl p-4 print:border-gray-200 print:mb-6 print:p-3">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300/80 print:text-gray-800">
                {activeTab === "hqs" ? "HQS Fail Progress" :
                 activeTab === "make_ready" ? "Make Ready Progress" :
                 "Pre-Move-Out Progress"}
              </span>
              <span className="text-xs font-extrabold text-blue-400 print:text-black">
                {completedItemsCount} / {totalItemsCount} Completed ({progressPercent}%)
              </span>
            </div>
            <div className="w-full h-2 bg-slate-900/60 rounded-full overflow-hidden border border-white/5 print:border-gray-300 print:bg-gray-100">
              <div
                className="h-full bg-gradient-to-r from-blue-600 via-blue-400 to-emerald-400 rounded-full transition-all duration-500 ease-out print:bg-gray-700"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* ── TAB 1: HQS FAIL CHECKLIST ── */}
          {activeTab === "hqs" && (
            <div>
              {/* Add Custom Item Form */}
              <form onSubmit={addCustomItem} className="mb-6 flex gap-2 print:hidden">
                <input
                  type="text"
                  value={newCustomText}
                  onChange={(e) => setNewCustomText(e.target.value)}
                  placeholder="Add custom checklist item manually..."
                  className="flex-grow px-4 py-1.5 bg-slate-950/30 border border-white/8 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all"
                />
                <Button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-all"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Item
                </Button>
              </form>

              {/* Emergency Section */}
              <section className="mb-8">
                <div className="inline-flex items-center gap-2 text-[0.72rem] font-bold tracking-widest uppercase px-3 py-1 rounded-full mb-3 bg-gradient-to-r from-red-600/25 to-red-600/12 border border-red-500/40 text-red-300 print:bg-red-50 print:border-red-400 print:text-red-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_6px_#ef4444] print:shadow-none" />
                  24-Hour Emergency Repair Items
                </div>

                <ul className="flex flex-col gap-2 list-none">
                  {hqsEmergencyItems.map((item) => {
                    const timestamp = checkedTimestamps[item.id];
                    const isChecked = !!timestamp;
                    return (
                      <li
                        key={item.id}
                        onClick={() => toggleItem(item.id)}
                        className={`flex items-start gap-3.5 p-3 px-4 rounded-xl bg-white/3 border border-white/6 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/8 hover:border-blue-400/20 hover:translate-x-1 print:hover:bg-white print:hover:border-gray-300 print:hover:translate-x-0 print:cursor-default print:bg-white print:border-gray-200 print:rounded-md print:p-3 print:gap-4 print:break-inside-avoid ${
                          isChecked ? "bg-blue-600/12 border-blue-400/30" : ""
                        }`}
                      >
                        <div
                          className={`flex-shrink-0 w-6 h-6 rounded-md relative mt-0.5 transition-all duration-200 print:w-[13pt] print:h-[13pt] print:rounded-sm print:bg-white print:border-[1.5px] print:border-gray-600 print:shadow-none ${
                            isChecked
                              ? "bg-gradient-to-br from-blue-500 to-blue-700 border-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.3)]"
                              : "bg-gradient-to-br from-[#1e3a6e] to-[#0f2040] border-blue-400/40 shadow-[3px_3px_6px_rgba(0,0,0,0.5),-1px_-1px_3px_rgba(255,255,255,0.06)]"
                          }`}
                        >
                          <Check className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-100 transition-all duration-200 print:hidden ${isChecked ? "scale-100 opacity-100" : "scale-0 opacity-0"}`} />
                        </div>
                        <div className="flex-grow flex flex-col gap-1">
                          <div className="flex items-start gap-2">
                            <span className="mt-0.5 print:hidden">{getCategoryIcon(item.category)}</span>
                            <span className={`text-[0.88rem] leading-relaxed text-[#c7d8f5] transition-all duration-200 print:text-black print:text-[9.5pt] print:leading-normal ${isChecked ? "line-through text-blue-300/50" : ""}`}>
                              {item.strongPrefix && <strong className="text-[#e2ecff] font-semibold mr-1.5 print:text-black">{item.strongPrefix}</strong>}
                              {item.text}
                            </span>
                          </div>
                          {isChecked && (
                            <div className="flex items-center gap-1 text-[9px] text-emerald-400/80 font-medium ml-6 print:text-gray-600 print:text-[7.5pt] print:ml-0">
                              <Clock className="h-2.5 w-2.5" />
                              <span>{timestamp}</span>
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Non-Emergency Section */}
              <section className={customItems.length > 0 ? "mb-8" : ""}>
                <div className="inline-flex items-center gap-2 text-[0.72rem] font-bold tracking-widest uppercase px-3 py-1 rounded-full mb-3 bg-gradient-to-r from-blue-600/25 to-blue-600/12 border border-blue-400/35 text-blue-300 print:bg-blue-50 print:border-blue-300 print:text-blue-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_6px_#60a5fa] print:shadow-none" />
                  Non-Emergency Items
                </div>

                <ul className="flex flex-col gap-2 list-none">
                  {hqsNonEmergencyItems.map((item) => {
                    const timestamp = checkedTimestamps[item.id];
                    const isChecked = !!timestamp;
                    return (
                      <li
                        key={item.id}
                        onClick={() => toggleItem(item.id)}
                        className={`flex items-start gap-3.5 p-3 px-4 rounded-xl bg-white/3 border border-white/6 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/8 hover:border-blue-400/20 hover:translate-x-1 print:hover:bg-white print:hover:border-gray-300 print:hover:translate-x-0 print:cursor-default print:bg-white print:border-gray-200 print:rounded-md print:p-3 print:gap-4 print:break-inside-avoid ${
                          isChecked ? "bg-blue-600/12 border-blue-400/30" : ""
                        }`}
                      >
                        <div
                          className={`flex-shrink-0 w-6 h-6 rounded-md relative mt-0.5 transition-all duration-200 print:w-[13pt] print:h-[13pt] print:rounded-sm print:bg-white print:border-[1.5px] print:border-gray-600 print:shadow-none ${
                            isChecked
                              ? "bg-gradient-to-br from-blue-500 to-blue-700 border-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.3)]"
                              : "bg-gradient-to-br from-[#1e3a6e] to-[#0f2040] border-blue-400/40 shadow-[3px_3px_6px_rgba(0,0,0,0.5),-1px_-1px_3px_rgba(255,255,255,0.06)]"
                          }`}
                        >
                          <Check className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-100 transition-all duration-200 print:hidden ${isChecked ? "scale-100 opacity-100" : "scale-0 opacity-0"}`} />
                        </div>
                        <div className="flex-grow flex flex-col gap-1">
                          <div className="flex items-start gap-2">
                            <span className="mt-0.5 print:hidden">{getCategoryIcon(item.category)}</span>
                            <span className={`text-[0.88rem] leading-relaxed text-[#c7d8f5] transition-all duration-200 print:text-black print:text-[9.5pt] print:leading-normal ${isChecked ? "line-through text-blue-300/50" : ""}`}>
                              {item.strongPrefix && <strong className="text-[#e2ecff] font-semibold mr-1.5 print:text-black">{item.strongPrefix}</strong>}
                              {item.text}
                            </span>
                          </div>
                          {isChecked && (
                            <div className="flex items-center gap-1 text-[9px] text-emerald-400/80 font-medium ml-6 print:text-gray-600 print:text-[7.5pt] print:ml-0">
                              <Clock className="h-2.5 w-2.5" />
                              <span>{timestamp}</span>
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Custom Checklist Section */}
              {customItems.length > 0 && (
                <section>
                  <div className="inline-flex items-center gap-2 text-[0.72rem] font-bold tracking-widest uppercase px-3 py-1 rounded-full mb-3 bg-gradient-to-r from-emerald-600/25 to-emerald-600/12 border border-emerald-400/35 text-emerald-300 print:bg-emerald-50 print:border-emerald-300 print:text-emerald-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399] print:shadow-none" />
                    Custom Checklist Items
                  </div>

                  <ul className="flex flex-col gap-2 list-none">
                    {customItems.map((item) => {
                      const timestamp = checkedTimestamps[item.id];
                      const isChecked = !!timestamp;
                      return (
                        <li
                          key={item.id}
                          onClick={() => toggleItem(item.id)}
                          className={`group flex items-start gap-3.5 p-3 px-4 rounded-xl bg-white/3 border border-white/6 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/8 hover:border-blue-400/20 hover:translate-x-1 print:hover:bg-white print:hover:border-gray-300 print:hover:translate-x-0 print:cursor-default print:bg-white print:border-gray-200 print:rounded-md print:p-3 print:gap-4 print:break-inside-avoid ${
                            isChecked ? "bg-blue-600/12 border-blue-400/30" : ""
                          }`}
                        >
                          <div
                            className={`flex-shrink-0 w-6 h-6 rounded-md relative mt-0.5 transition-all duration-200 print:w-[13pt] print:h-[13pt] print:rounded-sm print:bg-white print:border-[1.5px] print:border-gray-600 print:shadow-none ${
                              isChecked
                                ? "bg-gradient-to-br from-blue-500 to-blue-700 border-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.3)]"
                                : "bg-gradient-to-br from-[#1e3a6e] to-[#0f2040] border-blue-400/40 shadow-[3px_3px_6px_rgba(0,0,0,0.5),-1px_-1px_3px_rgba(255,255,255,0.06)]"
                            }`}
                          >
                            <Check className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-100 transition-all duration-200 print:hidden ${isChecked ? "scale-100 opacity-100" : "scale-0 opacity-0"}`} />
                          </div>
                          <div className="flex-grow flex flex-col gap-1">
                            <div className="flex items-start gap-2">
                              <span className="mt-0.5 print:hidden">{getCategoryIcon(item.category)}</span>
                              <span className={`text-[0.88rem] leading-relaxed text-[#c7d8f5] transition-all duration-200 print:text-black print:text-[9.5pt] print:leading-normal ${isChecked ? "line-through text-blue-300/50" : ""}`}>
                                {item.text}
                              </span>
                            </div>
                            {isChecked && (
                              <div className="flex items-center gap-1 text-[9px] text-emerald-400/80 font-medium ml-6 print:text-gray-600 print:text-[7.5pt] print:ml-0">
                                <Clock className="h-2.5 w-2.5" />
                                <span>{timestamp}</span>
                              </div>
                            )}
                          </div>
                          <button
                            onClick={(e) => removeCustomItem(item.id, e)}
                            className="opacity-0 group-hover:opacity-100 text-red-400/70 hover:text-red-400 p-1.5 rounded-md hover:bg-red-500/10 transition-all print:hidden"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </div>
          )}

          {/* ── TAB 2: MAKE READY CHECKLIST (Page 2) ── */}
          {activeTab === "make_ready" && (
            <div className="flex flex-col gap-6">
              {makeReadyItems.map((section) => (
                <section key={section.id} className="bg-slate-950/20 border border-white/5 rounded-xl p-4 sm:p-5 print:bg-white print:border-gray-300 print:p-4 print:break-inside-avoid">
                  <div className="flex items-center gap-2 mb-3 border-b border-white/10 pb-2 print:border-gray-300">
                    {getCategoryIcon(section.category)}
                    <h3 className="text-sm font-bold text-white tracking-wider uppercase print:text-black print:text-[10.5pt]">
                      {section.title}
                    </h3>
                  </div>

                  <ul className="flex flex-col gap-2.5">
                    {section.items.map((subItem, index) => {
                      const itemId = `${section.id}_${index}`;
                      const currentStatus = makeReadyStatus[itemId] || "";
                      const timestamp = checkedTimestamps[itemId];

                      return (
                        <li 
                          key={itemId}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2.5 px-3 rounded-lg bg-white/2 border border-white/5 print:bg-white print:border-gray-200 print:flex-row print:p-2"
                        >
                          <div className="flex-grow">
                            <span className="text-xs sm:text-sm text-slate-200 print:text-black print:text-[9.5pt]">
                              {subItem}
                            </span>
                            {timestamp && (
                              <div className="text-[9px] text-emerald-400/70 mt-1 flex items-center gap-1 print:text-gray-500 print:text-[7.5pt]">
                                <Clock className="h-2.5 w-2.5" />
                                <span>{timestamp}</span>
                              </div>
                            )}
                          </div>

                          {/* Status buttons: OK, R/R, CLEAN */}
                          <div className="flex gap-1.5 print:hidden">
                            <button
                              type="button"
                              onClick={() => handleMakeReadyStatus(itemId, "OK")}
                              className={`px-3 py-1 rounded text-[10px] font-extrabold tracking-wider transition-all ${
                                currentStatus === "OK"
                                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-950"
                                  : "bg-slate-900/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-white/5"
                              }`}
                            >
                              OK
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMakeReadyStatus(itemId, "RR")}
                              className={`px-3 py-1 rounded text-[10px] font-extrabold tracking-wider transition-all ${
                                currentStatus === "RR"
                                  ? "bg-amber-600 text-white shadow-md shadow-amber-950"
                                  : "bg-slate-900/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-white/5"
                              }`}
                            >
                              R/R
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMakeReadyStatus(itemId, "CLEAN")}
                              className={`px-3 py-1 rounded text-[10px] font-extrabold tracking-wider transition-all ${
                                currentStatus === "CLEAN"
                                  ? "bg-blue-600 text-white shadow-md shadow-blue-950"
                                  : "bg-slate-900/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-white/5"
                              }`}
                            >
                              CLEAN
                            </button>
                          </div>

                          {/* Printed Status Indicators */}
                          <div className="hidden print:flex gap-4 text-[8.5pt]">
                            <span className="flex items-center gap-1">
                              <span className={`w-3.5 h-3.5 border border-black rounded-sm inline-block ${currentStatus === "OK" ? "bg-gray-400" : ""}`} /> OK
                            </span>
                            <span className="flex items-center gap-1">
                              <span className={`w-3.5 h-3.5 border border-black rounded-sm inline-block ${currentStatus === "RR" ? "bg-gray-400" : ""}`} /> R/R
                            </span>
                            <span className="flex items-center gap-1">
                              <span className={`w-3.5 h-3.5 border border-black rounded-sm inline-block ${currentStatus === "CLEAN" ? "bg-gray-400" : ""}`} /> CLEAN
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {/* ── TAB 3: PRE-MOVE-OUT/SCHEDULING INSPECTION (Page 3) ── */}
          {activeTab === "pre_move_out" && (
            <div className="flex flex-col gap-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse print:text-black">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-blue-300/80 print:border-gray-400 print:text-black print:text-[8.5pt]">
                      <th className="py-2.5 w-1/3">Work Needed / Item</th>
                      <th className="py-2.5 px-2 w-1/6">Status</th>
                      <th className="py-2.5 px-2 w-1/6">Est. Date</th>
                      <th className="py-2.5 px-2 w-1/6">Vendor</th>
                      <th className="py-2.5 px-2 w-1/4">Comments / Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preMoveOutItems.map((item) => {
                      const state = preMoveOutStatus[item.id] || { needed: "", date: "", vendor: "", comments: "" };
                      const timestamp = checkedTimestamps[item.id];

                      return (
                        <tr 
                          key={item.id} 
                          className="border-b border-white/5 hover:bg-white/1 transition-all print:border-gray-200 print:hover:bg-white"
                        >
                          <td className="py-3 pr-3">
                            <div className="font-semibold text-xs sm:text-sm text-slate-200 print:text-black print:text-[9pt]">
                              {item.label}
                            </div>
                            <div className="text-[10px] text-slate-500 print:text-gray-600 print:text-[7.5pt]">
                              {item.desc}
                            </div>
                            {timestamp && (
                              <div className="text-[8px] text-emerald-400/60 mt-1 flex items-center gap-0.5 print:hidden">
                                <Clock className="h-2 w-2" />
                                <span>{timestamp}</span>
                              </div>
                            )}
                          </td>

                          {/* Work Needed select dropdown */}
                          <td className="py-3 px-2 print:py-1">
                            <select
                              value={state.needed}
                              onChange={(e) => handlePreMoveOutChange(item.id, "needed", e.target.value)}
                              className="w-full bg-slate-950/40 border border-white/10 rounded px-1.5 py-1 text-xs text-white focus:outline-none focus:border-blue-400/50 print:bg-white print:border-gray-300 print:text-black print:text-[8.5pt]"
                            >
                              <option value="" className="bg-slate-950 text-white">None</option>
                              <option value="Touch-up" className="bg-slate-950 text-white">Touch-up</option>
                              <option value="Complete" className="bg-slate-950 text-white">Complete</option>
                              <option value="Repair" className="bg-slate-950 text-white">Repair</option>
                              <option value="Replace" className="bg-slate-950 text-white">Replace</option>
                              <option value="Clean" className="bg-slate-950 text-white">Clean</option>
                            </select>
                          </td>

                          {/* Date input */}
                          <td className="py-3 px-2 print:py-1">
                            <input
                              type="text"
                              placeholder="MM/DD"
                              value={state.date}
                              onChange={(e) => handlePreMoveOutChange(item.id, "date", e.target.value)}
                              className="w-full bg-slate-950/40 border border-white/10 rounded px-1.5 py-1 text-xs text-white focus:outline-none focus:border-blue-400/50 placeholder-slate-600 print:bg-white print:border-gray-300 print:text-black print:text-[8.5pt]"
                            />
                          </td>

                          {/* Vendor input */}
                          <td className="py-3 px-2 print:py-1">
                            <input
                              type="text"
                              placeholder="Vendor"
                              value={state.vendor}
                              onChange={(e) => handlePreMoveOutChange(item.id, "vendor", e.target.value)}
                              className="w-full bg-slate-950/40 border border-white/10 rounded px-1.5 py-1 text-xs text-white focus:outline-none focus:border-blue-400/50 placeholder-slate-600 print:bg-white print:border-gray-300 print:text-black print:text-[8.5pt]"
                            />
                          </td>

                          {/* Comments text field */}
                          <td className="py-3 px-2 print:py-1">
                            <input
                              type="text"
                              placeholder="Notes..."
                              value={state.comments}
                              onChange={(e) => handlePreMoveOutChange(item.id, "comments", e.target.value)}
                              className="w-full bg-slate-950/40 border border-white/10 rounded px-1.5 py-1 text-xs text-white focus:outline-none focus:border-blue-400/50 placeholder-slate-600 print:bg-white print:border-gray-300 print:text-black print:text-[8.5pt]"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </main>

        {/* ── Footer ── */}
        <footer className="text-center mt-10 text-xs text-blue-300/40 tracking-wider print:text-gray-500 print:mt-6 print:border-t print:border-gray-200 print:pt-4">
          &copy; ApartmentCorp &mdash; HQS Operations Reference Suite
        </footer>
      </div>
    </div>
  );
}
