import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { 
  Check, Printer, RefreshCw, Plus, Trash2, Calendar, Building, Hash, 
  Flame, Droplets, Zap, ShieldAlert, Paintbrush, ShieldCheck, HelpCircle, 
  Sparkles, Save, FileText, Menu, X, CheckSquare, PlusCircle, User, Clock, 
  CheckCircle2, DollarSign, Edit3, Lock, Eye
} from "lucide-react";

interface ChecklistItem {
  id: string;
  text: string;
  strongPrefix?: string;
  isCustom?: boolean;
  category?: "fire" | "plumbing" | "electric" | "paint" | "structural" | "general" | "clean" | "hvac" | "lock";
}

interface ChargeItem {
  id: string;
  name: string;
  price: string; // editable string, e.g. "$75.00" or "80.00 & up" or "N/A"
}

interface ChargeCategory {
  category: string;
  items: ChargeItem[];
}

interface InspectionRecord {
  id: string;
  name?: string; // Optional custom label for the record
  building: string;
  unit: string;
  managerName: string;
  customItems: ChecklistItem[];
  checkedTimestamps: Record<string, string>; // Maps itemId -> "Timestamp by ManagerName"
  makeReadyStatus: Record<string, "OK" | "RR" | "CLEAN" | "">; // Maps itemId -> status for Page 2
  preMoveOutStatus: Record<string, { needed: string; date: string; vendor: string; comments: string }>; // For Page 3
  chargeListPrices: Record<string, string>; // Maps chargeItemId -> custom price override
  chargeListChecked?: Record<string, boolean>; // Maps chargeItemId -> checked status for Total Calculator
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

// Default Pricing Numbers (Page 1 & Page 2 of the Charge List PDF)
const DEFAULT_CHARGE_CATEGORIES: ChargeCategory[] = [
  {
    category: "Bathroom Repairs",
    items: [
      { id: "c_bath_1", name: "Bathroom Sink", price: "$75.00" },
      { id: "c_bath_2", name: "Bathroom Sink Faucet", price: "$50.00" },
      { id: "c_bath_3", name: "Tub & Tile Caulk", price: "$5.00" },
      { id: "c_bath_4", name: "Toilet Tank", price: "$50.00 & up" },
      { id: "c_bath_5", name: "Toilet Lid", price: "$35.00 & up" },
      { id: "c_bath_6", name: "Toilet Bowl", price: "$80.00 & up" },
      { id: "c_bath_7", name: "Toilet Seat", price: "$30.00" },
      { id: "c_bath_8", name: "Towel Rack", price: "$20.00" },
      { id: "c_bath_9", name: "Towel Rank Ends", price: "$8.00" },
      { id: "c_bath_10", name: "Toilet Tissue Holder", price: "$10.00" },
      { id: "c_bath_11", name: "Toilet Tissue Roller", price: "$5.00" },
      { id: "c_bath_12", name: "Ceramic Soap Dish", price: "$40.00 & up" },
      { id: "c_bath_13", name: "Shower Rod Broken or Bent", price: "$12.00" },
    ]
  },
  {
    category: "Kitchen & Appliances",
    items: [
      { id: "c_kit_1", name: "Counter Tops - per ln. ft.", price: "$85.00 & up" },
      { id: "c_kit_2", name: "Stove Knobs", price: "$12.00" },
      { id: "c_kit_3", name: "Stove Reflector Pans", price: "N/A" },
      { id: "c_kit_4", name: "Stove Broiler Pans", price: "N/A" },
      { id: "c_kit_5", name: "Stove Gratings", price: "$20.00 & up" },
      { id: "c_kit_6", name: "Refrigerator Crisper Cover", price: "$40.00 & up" },
      { id: "c_kit_7", name: "Ice Tray", price: "N/A" },
      { id: "c_kit_8", name: "Refrigerator Light", price: "$6.50" },
      { id: "c_kit_9", name: "Misuse of Refrigerator", price: "$400.00" },
      { id: "c_kit_10", name: "Garbage Disposal Replace", price: "$75.00" },
      { id: "c_kit_11", name: "Cabinet Door", price: "$55.00 & up" },
    ]
  },
  {
    category: "Doors & Trim",
    items: [
      { id: "c_door_1", name: "Exterior Doors", price: "To be determined" },
      { id: "c_door_2", name: "Door Jams", price: "$95.00" },
      { id: "c_door_3", name: "Thresholds", price: "$40.00 & up" },
      { id: "c_door_4", name: "Caulk", price: "$15.00 & up" },
      { id: "c_door_5", name: "Door Trim", price: "$35.00 & up" },
      { id: "c_door_6", name: "Dry Wall Screws", price: "$4.00" },
      { id: "c_door_7", name: "Labor to Paint Doors", price: "$60.00" },
      { id: "c_door_8", name: "Interior Door & Frame", price: "$50.00 & up" },
      { id: "c_door_9", name: "Door & Frame (Paint)", price: "$45.00" },
      { id: "c_door_10", name: "Privacy Door Knob", price: "$35.00" },
      { id: "c_door_11", name: "Passage Door Knob", price: "$25.00" },
      { id: "c_door_12", name: "Lost Keys (Door)", price: "$60.00" },
      { id: "c_door_13", name: "Replace Mailbox Lock", price: "$25.00" },
    ]
  },
  {
    category: "Sheetrock Repairs (Painting Not Included)",
    items: [
      { id: "c_sr_1", name: "WALLS: 6\"X6\"", price: "$45.00" },
      { id: "c_sr_2", name: "WALLS: 1'X1'", price: "$85.00" },
      { id: "c_sr_3", name: "WALLS: 2'X2'", price: "$125.00" },
      { id: "c_sr_4", name: "WALLS: 3'X3'", price: "$185.00" },
      { id: "c_sr_5", name: "CEILING: 6\"X6\"", price: "$65.00" },
      { id: "c_sr_6", name: "CEILING: 1'X1'", price: "$100.00" },
      { id: "c_sr_7", name: "CEILING: 2'X2'", price: "$145.00" },
      { id: "c_sr_8", name: "CEILING: 3'X3'", price: "$200.00" },
      { id: "c_sr_9", name: "Writing on Walls (per sq. ft.)", price: "$8.00" },
    ]
  },
  {
    category: "Electrical & Lighting",
    items: [
      { id: "c_elec_1", name: "Outside Light Fixture", price: "$40.00" },
      { id: "c_elec_2", name: "Outside Light Globe", price: "$7.00" },
      { id: "c_elec_3", name: "Hall Fixture", price: "$20.00 & up" },
      { id: "c_elec_4", name: "Hall Fixture Globe", price: "$15.00" },
      { id: "c_elec_5", name: "Dining Room Fixture", price: "$35.00 & up" },
      { id: "c_elec_6", name: "Dining Room Globe", price: "$20.00" },
      { id: "c_elec_7", name: "Kitchen Fixture", price: "$50.00 & up" },
      { id: "c_elec_8", name: "Kitchen Fixture Globe", price: "$20.00" },
      { id: "c_elec_9", name: "Receptacles", price: "$20.00" },
      { id: "c_elec_10", name: "Smoke Alarm", price: "$40.00 & up" },
      { id: "c_elec_11", name: "Smoke Alarm Battery", price: "$3.75" },
      { id: "c_elec_12", name: "Missing or Burnt out Light Bulbs", price: "$6.00" },
      { id: "c_elec_13", name: "Replacing Missing Light Bulbs (each)", price: "$6.00 each" },
      { id: "c_elec_14", name: "Broken Thermostat", price: "$40.00" },
    ]
  },
  {
    category: "Paint & Consumables",
    items: [
      { id: "c_paint_1", name: "White Semi-Gloss (Per Gallon)", price: "$47.00" },
      { id: "c_paint_2", name: "White Ceiling Paint (Per Gallon)", price: "$47.00" },
      { id: "c_paint_3", name: "Kiltz (Stain Remover) (Per Can)", price: "$20.00 per can" },
      { id: "c_paint_4", name: "Labor Charge Per Hour", price: "$100.00" },
    ]
  },
  {
    category: "General Maintenance & Unclogging",
    items: [
      { id: "c_maint_1", name: "Base Board Per Foot", price: "$.95" },
      { id: "c_maint_2", name: "Window Glass", price: "To be determined" },
      { id: "c_maint_3", name: "Changing Lock", price: "$60.00" },
      { id: "c_maint_4", name: "Unclog Toilet", price: "$50.00" },
      { id: "c_maint_5", name: "Unclog Bathroom Sink", price: "$30.00" },
      { id: "c_maint_6", name: "Unclog Kitchen Sink", price: "$30.00" },
      { id: "c_maint_7", name: "Installing Locks w/o permission", price: "$75.00" },
      { id: "c_maint_8", name: "Fire Extinguisher", price: "$55.00" },
      { id: "c_maint_9", name: "Window Screens", price: "$35.00 & up" },
      { id: "c_maint_10", name: "Damaged Drapes/Blinds", price: "$25.00 & up" },
      { id: "c_maint_11", name: "Damaged Rods", price: "N/A" },
      { id: "c_maint_12", name: "A/C Vents & Filters (Dirty)", price: "$10.00" },
      { id: "c_maint_13", name: "Carpet Torn or Soiled (per sq. ft.)", price: "N/A" },
    ]
  },
  {
    category: "Violations & Fines",
    items: [
      { id: "c_fine_1", name: "Parking on Grass", price: "$75.00" },
      { id: "c_fine_2", name: "Parking in Fire Lanes", price: "$75.00" },
      { id: "c_fine_3", name: "Parking in \"No Parking\"", price: "$75.00" },
      { id: "c_fine_4", name: "Failure to Pay for Repairs in 30 Days", price: "$75.00" },
      { id: "c_fine_5", name: "Spray Violations", price: "N/A" },
    ]
  },
  {
    category: "Patio & Glass",
    items: [
      { id: "c_glass_1", name: "Broken Glass (Patio)", price: "$210.00 & Up" },
      { id: "c_glass_2", name: "Single Pane 34X76", price: "$260.00" },
      { id: "c_glass_3", name: "Double Pane 34X76", price: "$385.00" },
    ]
  },
  {
    category: "Cleaning Fees",
    items: [
      { id: "c_clean_1", name: "General Cleaning: 1 bdr", price: "$145.00" },
      { id: "c_clean_2", name: "General Cleaning: 2 bdr", price: "$165.00" },
      { id: "c_clean_3", name: "General Cleaning: 3 bdr", price: "$185.00" },
      { id: "c_clean_4", name: "General Cleaning: 4 bdr", price: "$200.00" },
      { id: "c_clean_5", name: "Refrigerator Cleaning", price: "$75.00" },
      { id: "c_clean_6", name: "Cleaning Range, Oven or Oven Hood", price: "$75.00" },
      { id: "c_clean_7", name: "Carrying Out Trash", price: "$25.00 and up" },
      { id: "c_clean_8", name: "Vacuum and Steam Clean Carpets", price: "$50.00 & up" },
      { id: "c_clean_9", name: "Cleaning Cabinets and Closets", price: "$25.00" },
      { id: "c_clean_10", name: "Cleaning Tub, Face Basin Sink or Commode", price: "$50.00" },
    ]
  },
  {
    category: "Administrative & Keys",
    items: [
      { id: "c_admin_1", name: "Mail Box Key", price: "$25.00" },
      { id: "c_admin_2", name: "Keys (not returned)", price: "$60.00 each" },
      { id: "c_admin_3", name: "Per Gate Card", price: "N/A" },
      { id: "c_admin_4", name: "Per Gate Keys", price: "N/A" },
      { id: "c_admin_5", name: "Gate Repairs – Resident’s Damage", price: "Full Charge of Repair" },
      { id: "c_admin_6", name: "Late Charge: Paying After 3rd", price: "$150.00" },
      { id: "c_admin_7", name: "Late Charge: Due For Each Day After 4th", price: "$15" },
      { id: "c_admin_8", name: "Eviction Filing Charges", price: "$TBD (+ $90 per additional adult)" },
    ]
  }
];

// Regional Pricing Presets
const REGIONAL_PRESETS: Record<string, Record<string, string>> = {
  default: {}, // Default prices (empty means fall back to defaults)
  brandon_tx: {
    c_bath_1: "$85.00",
    c_bath_2: "$55.00",
    c_bath_7: "$35.00",
    c_bath_13: "$15.00",
    c_kit_1: "$95.00 & up",
    c_kit_9: "$450.00",
    c_door_2: "$105.00",
    c_door_10: "$40.00",
    c_sr_1: "$50.00",
    c_sr_2: "$95.00",
    c_sr_3: "$140.00",
    c_elec_12: "$8.00",
    c_elec_13: "$8.00 each",
    c_paint_4: "$110.00",
    c_clean_1: "$155.00",
    c_clean_2: "$175.00",
    c_clean_3: "$195.00",
    c_clean_4: "$215.00",
  },
  chris_fl: {
    c_bath_1: "$90.00",
    c_bath_4: "$60.00 & up",
    c_bath_6: "$90.00 & up",
    c_kit_1: "$90.00 & up",
    c_door_2: "$110.00",
    c_door_12: "$75.00",
    c_sr_1: "$55.00",
    c_sr_2: "$100.00",
    c_sr_3: "$150.00",
    c_paint_4: "$120.00",
    c_maint_3: "$75.00",
    c_maint_4: "$65.00",
    c_clean_1: "$160.00",
    c_clean_2: "$180.00",
    c_clean_3: "$200.00",
    c_clean_4: "$225.00",
  },
  bob_la: {
    c_bath_1: "$70.00",
    c_bath_2: "$45.00",
    c_bath_7: "$25.00",
    c_kit_9: "$350.00",
    c_door_2: "$85.00",
    c_door_10: "$30.00",
    c_sr_1: "$40.00",
    c_sr_2: "$75.00",
    c_sr_3: "$110.00",
    c_paint_4: "$90.00",
    c_clean_1: "$135.00",
    c_clean_2: "$155.00",
    c_clean_3: "$175.00",
    c_clean_4: "$190.00",
  }
};

export default function Home() {
  const [, setLocation] = useLocation();

  // ── Employee session ──
  const { data: empSession, isLoading: sessionLoading } = trpc.employee.me.useQuery();
  const logoutMutation = trpc.employee.logout.useMutation({
    onSuccess: () => setLocation("/login"),
  });
  const utils = trpc.useUtils();

  // Redirect to login only after session check confirms no user (don't block render)
  useEffect(() => {
    if (!sessionLoading && !empSession) {
      setLocation("/login");
    }
  }, [empSession, sessionLoading]);

  // Show the app immediately while session loads — redirect fires after check

  // ── Tab Management ──
  const [activeTab, setActiveRecordTab] = useState<"hqs" | "make_ready" | "pre_move_out" | "charge_list">("hqs");

  // ── DB-backed records ──
  const { data: dbRecords = [], refetch: refetchRecords } = trpc.employee.records.list.useQuery(
    undefined,
    { enabled: !!empSession }
  );
  const createRecordMutation = trpc.employee.records.create.useMutation({
    onSuccess: () => refetchRecords(),
  });
  const updateRecordMutation = trpc.employee.records.update.useMutation({
    onSuccess: () => refetchRecords(),
  });
  const deleteRecordMutation = trpc.employee.records.delete.useMutation({
    onSuccess: () => refetchRecords(),
  });

  // ── Active record state (numeric DB id, or null = "new unsaved") ──
  const [activeRecordId, setActiveRecordId] = useState<number | null>(null);

  // Derive the records list from DB
  const records = dbRecords;

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [renameModal, setRenameModal] = useState<{ id: number; currentName: string } | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [saveAsModal, setSaveAsModal] = useState<{ id: number | null } | null>(null);
  const [saveAsName, setSaveAsName] = useState("");

  // ── State of Active Inspection ──
  const [building, setBuilding] = useState("");
  const [unit, setUnit] = useState("");
  const [managerName, setManagerName] = useState("");
  const [inspectionDate, setInspectionDate] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  // datetime-local value (YYYY-MM-DDTHH:MM) for the native picker
  const [datePickerValue, setDatePickerValue] = useState(() => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  });
  const [customItems, setCustomItems] = useState<ChecklistItem[]>([]);
  const [checkedTimestamps, setCheckedTimestamps] = useState<Record<string, string>>({});
  const [makeReadyStatus, setMakeReadyStatus] = useState<Record<string, "OK" | "RR" | "CLEAN" | "">>({});
  const [preMoveOutStatus, setPreMoveOutStatus] = useState<Record<string, { needed: string; date: string; vendor: string; comments: string }>>({});
  const [chargeListPrices, setChargeListPrices] = useState<Record<string, string>>({});
  const [chargeListChecked, setChargeListChecked] = useState<Record<string, boolean>>({});
  const [newCustomText, setNewCustomText] = useState("");
  const [printBlankAll, setPrintBlankAll] = useState(false);
  const [printFilledAll, setPrintFilledAll] = useState(false);

  const [pdfExporting, setPdfExporting] = useState<"blank" | "filled" | "current" | null>(null);

  const downloadPdf = async (blank: boolean, tab?: string) => {
    const mode = tab ? "current" : (blank ? "blank" : "filled");
    setPdfExporting(mode);
    try {
      const formData = blank ? undefined : {
        building, unit, managerName, inspectionDate,
        checkedTimestamps, makeReadyStatus, preMoveOutStatus,
        chargeListPrices, chargeListChecked,
      };
      const employeeName = empSession?.name || "";
      const res = await fetch("/api/pdf/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ blank, formData, tab, employeeName }),
      });
      if (!res.ok) throw new Error("PDF generation failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const empSlug = employeeName.replace(/\s+/g, "_");
      const buildingSlug = (building || "").replace(/\s+/g, "_");
      const tabLabel = tab ? `_${tab}` : "_All_Tabs";
      a.download = blank
        ? `ApartmentCorp_Blank${tabLabel}_${empSlug || "Forms"}.pdf`
        : `ApartmentCorp_Inspection${tabLabel}_${buildingSlug || "Filled"}_${empSlug}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("PDF export error:", err);
      alert("PDF export failed. Please try again.");
    } finally {
      setPdfExporting(null);
    }
  };

  const exportAllBlank = () => downloadPdf(true);

  const exportAllFilled = () => downloadPdf(false);

  const exportCurrentTab = () => downloadPdf(false, activeTab);

  useEffect(() => {
    if (printBlankAll) {
      document.body.classList.add("printing-blank-all");
    } else {
      document.body.classList.remove("printing-blank-all");
    }
    return () => document.body.classList.remove("printing-blank-all");
  }, [printBlankAll]);

  useEffect(() => {
    if (printFilledAll) {
      document.body.classList.add("printing-filled-all");
    } else {
      document.body.classList.remove("printing-filled-all");
    }
    return () => document.body.classList.remove("printing-filled-all");
  }, [printFilledAll]);

  // ── Synthesize Uplifting "Breath of Fresh Air" Chime Sound ──
  const playUpliftingChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const now = audioCtx.currentTime;

      // White noise burst — sounds like a real mechanical click
      const bufferSize = audioCtx.sampleRate * 0.02; // 20ms of noise
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1);
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      // Shape the noise into a sharp click envelope
      const gainNode = audioCtx.createGain();
      gainNode.gain.setValueAtTime(0.4, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

      // High-pass filter to make it crisp, not boomy
      const filter = audioCtx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 1000;

      noise.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      noise.start(now);
      noise.stop(now + 0.02);
    } catch (e) {
      console.warn("AudioContext blocked or failed to load:", e);
    }
  };

  // Helper: serialize current form state to a JSON string for DB storage
  const serializeFormData = () => JSON.stringify({
    building, unit, managerName, inspectionDate,
    customItems, checkedTimestamps, makeReadyStatus,
    preMoveOutStatus, chargeListPrices, chargeListChecked,
  });

  // Helper: deserialize DB data blob into form state
  const loadFromData = (data: string) => {
    try {
      const d = JSON.parse(data);
      setBuilding(d.building || "");
      setUnit(d.unit || "");
      setManagerName(d.managerName || "");
      setInspectionDate(d.inspectionDate || "");
      setCustomItems(d.customItems || []);
      setCheckedTimestamps(d.checkedTimestamps || {});
      setMakeReadyStatus(d.makeReadyStatus || {});
      setPreMoveOutStatus(d.preMoveOutStatus || {});
      setChargeListPrices(d.chargeListPrices || {});
      setChargeListChecked(d.chargeListChecked || {});
    } catch (e) {
      console.error("Error loading record data:", e);
    }
  };

  // ── Load Active Record from DB when selection changes ──
  useEffect(() => {
    if (activeRecordId === null) {
      // New unsaved record — clear all fields, pre-fill manager from session
      setBuilding(""); setUnit("");
      setManagerName(empSession?.name || "");
      setInspectionDate("");
      setCustomItems([]); setCheckedTimestamps({}); setMakeReadyStatus({});
      setPreMoveOutStatus({}); setChargeListPrices({}); setChargeListChecked({});
    } else {
      const active = records.find(r => r.id === activeRecordId);
      if (active) loadFromData(active.data);
    }
  }, [activeRecordId, records.length]);

  // ── Auto-Save to DB (debounced 1.5s) ──
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRecordIdRef = useRef(activeRecordId);
  activeRecordIdRef.current = activeRecordId;

  useEffect(() => {
    if (activeRecordId === null) return; // Don't auto-save unsaved records
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const id = activeRecordIdRef.current;
      if (id === null) return;
      const rec = records.find(r => r.id === id);
      if (!rec) return;
      updateRecordMutation.mutate({
        id,
        recordName: rec.recordName,
        data: serializeFormData(),
      });
    }, 1500);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [building, unit, managerName, inspectionDate, customItems, checkedTimestamps, makeReadyStatus, preMoveOutStatus, chargeListPrices, chargeListChecked]);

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

  const handlePriceChange = (itemId: string, newPrice: string) => {
    setChargeListPrices((prev) => ({
      ...prev,
      [itemId]: newPrice
    }));
  };

  // Helper to format a string as currency on enter or blur
  const formatAsCurrency = (itemId: string, value: string) => {
    // Strip everything except numbers, decimal point, and negative sign
    const cleanValue = value.replace(/[^0-9.-]/g, "");
    const parsed = parseFloat(cleanValue);

    if (!isNaN(parsed)) {
      // Always write the formatted value so React sees a change and re-renders
      const formatted = `$${parsed.toFixed(2)}`;
      setChargeListPrices((prev) => ({ ...prev, [itemId]: formatted }));
    } else if (!value.trim()) {
      // Empty field — restore the default price
      const defaultItem = DEFAULT_CHARGE_CATEGORIES
        .flatMap(cat => cat.items)
        .find(item => item.id === itemId);
      if (defaultItem) {
        setChargeListPrices((prev) => ({ ...prev, [itemId]: defaultItem.price }));
      }
    }
    // Non-numeric non-empty strings ("N/A", "To be determined") are kept as-is
  };

  // Toggle charge item checked state
  const toggleChargeItem = (itemId: string) => {
    setChargeListChecked((prev) => {
      const updated = { ...prev, [itemId]: !prev[itemId] };
      playUpliftingChime();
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

  const createNewRecord = async () => {
    const label = `New Inspection ${new Date().toLocaleDateString()}`;
    const data = JSON.stringify({ building: "", unit: "", managerName: "", inspectionDate: "", customItems: [], checkedTimestamps: {}, makeReadyStatus: {}, preMoveOutStatus: {}, chargeListPrices: {}, chargeListChecked: {} });
    const created = await createRecordMutation.mutateAsync({ recordName: label, data });
    if (created) setActiveRecordId(created.id);
    setSidebarOpen(false);
  };

  const deleteRecord = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this entire inspection record?")) {
      deleteRecordMutation.mutate({ id });
      if (activeRecordId === id) setActiveRecordId(records.find(r => r.id !== id)?.id ?? null);
    }
  };

  const renameRecord = (id: number, newName: string) => {
    const rec = records.find(r => r.id === id);
    if (!rec) return;
    updateRecordMutation.mutate({ id, recordName: newName.trim() || rec.recordName, data: rec.data });
    setRenameModal(null);
    setRenameValue("");
  };

  const saveAsRecord = async (sourceId: number | null, newName: string) => {
    const sourceData = sourceId === null
      ? serializeFormData()
      : (records.find(r => r.id === sourceId)?.data ?? serializeFormData());
    const label = newName.trim() || `Copy ${new Date().toLocaleDateString()}`;
    const created = await createRecordMutation.mutateAsync({ recordName: label, data: sourceData });
    if (created) setActiveRecordId(created.id);
    setSaveAsModal(null);
    setSaveAsName("");
    setSidebarOpen(false);
  };

  const resetAll = () => {
    if (window.confirm("Are you sure you want to reset this checklist progress, custom items, and unit details?")) {
      setBuilding("");
      setUnit("");
      setCustomItems([]);
      setCheckedTimestamps({});
      setMakeReadyStatus({});
      setPreMoveOutStatus({});
      setChargeListPrices({});
      setChargeListChecked({});
    }
  };

  const clearForm = () => {
    setBuilding("");
    setUnit("");
    setManagerName(empSession?.name || "");
    setInspectionDate("");
    setDatePickerValue("");
    setCustomItems([]);
    setCheckedTimestamps({});
    setMakeReadyStatus({});
    setPreMoveOutStatus({});
    setChargeListPrices({});
    setChargeListChecked({});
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
    activeTab === "pre_move_out" ? preMoveOutItems.length :
    DEFAULT_CHARGE_CATEGORIES.reduce((acc, cat) => acc + cat.items.length, 0);

  const completedItemsCount = 
    activeTab === "hqs" ? Object.keys(checkedTimestamps).filter(k => k.startsWith("e") || k.startsWith("ne") || k.startsWith("custom")).length :
    activeTab === "make_ready" ? Object.keys(makeReadyStatus).filter(k => makeReadyStatus[k] !== "").length :
    activeTab === "pre_move_out" ? Object.keys(preMoveOutStatus).filter(k => preMoveOutStatus[k]?.needed !== "").length :
    Object.keys(chargeListChecked).filter(k => chargeListChecked[k]).length; // count of checked items in charge list

  // Calculate sum of checked items in Charge List
  const totalCheckedCharges = DEFAULT_CHARGE_CATEGORIES.flatMap(cat => cat.items).reduce((sum, item) => {
    const isChecked = chargeListChecked[item.id] || false;
    if (!isChecked) return sum;

    const currentPrice = chargeListPrices[item.id] !== undefined ? chargeListPrices[item.id] : item.price;
    // Extract numerical value from price string (e.g. "$75.00" -> 75.00, "$40.00 & up" -> 40.00, "$.95" -> 0.95)
    const cleanValue = currentPrice.replace(/[^0-9.-]/g, "");
    const parsed = parseFloat(cleanValue);
    
    return sum + (isNaN(parsed) ? 0 : parsed);
  }, 0);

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
          {/* Default / Active record */}
          <div className={`p-3 rounded-lg border relative group transition-all ${
              activeRecordId === null
                ? "bg-blue-600/15 border-blue-400/40 text-white"
                : "bg-slate-950/20 border-white/5 text-slate-400 hover:bg-white/5"
            }`}>
            <div className="cursor-pointer" onClick={() => { setActiveRecordId(null); setSidebarOpen(false); }}>
              <div className="font-semibold text-xs truncate pr-6">{building || "Unsaved Inspection"}</div>
              <div className="text-[10px] text-slate-500 mt-1">Unit: {unit || "—"} | Mgr: {managerName || "—"}</div>
            </div>
            <div className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 flex gap-0.5 transition-opacity">
              <button
                onClick={(e) => { e.stopPropagation(); setSaveAsModal({ id: null }); setSaveAsName(`${building || "New"} Unit ${unit || "?"}`); }}
                title="Save As"
                className="p-1 rounded text-blue-400 hover:text-blue-300 hover:bg-white/5"
              ><Save className="h-3 w-3" /></button>
            </div>
          </div>

          {records.map((r) => (
            <div
              key={r.id}
              className={`p-3 rounded-lg border relative group transition-all ${
                activeRecordId === r.id
                  ? "bg-blue-600/15 border-blue-400/40 text-white"
                  : "bg-slate-950/20 border-white/5 text-slate-400 hover:bg-white/5"
              }`}
            >
              <div className="cursor-pointer" onClick={() => { setActiveRecordId(r.id); setSidebarOpen(false); }}>
                <div className="font-semibold text-xs truncate pr-14">
                  {r.recordName || "Unnamed Inspection"}
                </div>
                <div className="text-[10px] text-slate-500 mt-1 flex justify-between">
                  <span>{new Date(r.updatedAt).toLocaleDateString()}</span>
                  <span>saved</span>
                </div>
              </div>
              <div className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 flex gap-0.5 transition-opacity">
                <button
                  onClick={(e) => { e.stopPropagation(); setRenameModal({ id: r.id, currentName: r.recordName }); setRenameValue(r.recordName); }}
                  title="Rename"
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/5"
                ><Edit3 className="h-3 w-3" /></button>
                <button
                  onClick={(e) => { e.stopPropagation(); setSaveAsModal({ id: r.id }); setSaveAsName(`Copy of ${r.recordName}`); }}
                  title="Save As (Duplicate)"
                  className="p-1 rounded text-blue-400 hover:text-blue-300 hover:bg-white/5"
                ><Save className="h-3 w-3" /></button>
                <button
                  onClick={(e) => deleteRecord(r.id, e)}
                  title="Delete"
                  className="p-1 rounded text-red-400 hover:text-red-300 hover:bg-white/5"
                ><Trash2 className="h-3 w-3" /></button>
              </div>
            </div>
          ))}
        </div>

        <div className="text-[10px] text-slate-500 text-center border-t border-white/10 pt-4">
          &copy; ApartmentCorp Inspector Suite
        </div>
      </aside>

      {/* ── Rename Modal ── */}
      {renameModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setRenameModal(null)}>
          <div className="bg-slate-900 border border-white/15 rounded-2xl p-5 w-80 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="text-sm font-bold text-white mb-1">Rename Inspection</div>
            <div className="text-[10px] text-slate-400 mb-3">Enter a custom label for this record.</div>
            <input
              type="text"
              value={renameValue}
              onChange={e => setRenameValue(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") renameRecord(renameModal.id, renameValue); if (e.key === "Escape") setRenameModal(null); }}
              autoFocus
              placeholder="e.g. Unit 12 - Move-Out June"
              className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 mb-3"
            />
            <div className="flex gap-2">
              <button onClick={() => setRenameModal(null)} className="flex-1 py-1.5 rounded-lg text-xs text-slate-400 bg-slate-800 hover:bg-slate-700 transition-colors">Cancel</button>
              <button onClick={() => renameRecord(renameModal.id, renameValue)} className="flex-1 py-1.5 rounded-lg text-xs text-white bg-blue-600 hover:bg-blue-500 transition-colors">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Save As Modal ── */}
      {saveAsModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setSaveAsModal(null)}>
          <div className="bg-slate-900 border border-white/15 rounded-2xl p-5 w-80 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="text-sm font-bold text-white mb-1">Save As (Duplicate)</div>
            <div className="text-[10px] text-slate-400 mb-3">Creates a copy of this inspection with all current data.</div>
            <input
              type="text"
              value={saveAsName}
              onChange={e => setSaveAsName(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") saveAsRecord(saveAsModal.id, saveAsName); if (e.key === "Escape") setSaveAsModal(null); }}
              autoFocus
              placeholder="Name for the copy"
              className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 mb-3"
            />
            <div className="flex gap-2">
              <button onClick={() => setSaveAsModal(null)} className="flex-1 py-1.5 rounded-lg text-xs text-slate-400 bg-slate-800 hover:bg-slate-700 transition-colors">Cancel</button>
              <button onClick={() => saveAsRecord(saveAsModal.id, saveAsName)} className="flex-1 py-1.5 rounded-lg text-xs text-white bg-blue-600 hover:bg-blue-500 transition-colors">Duplicate</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Content Area ── */}
      <div className="flex-grow min-h-screen overflow-y-auto px-4 py-8 sm:py-12 print:p-0 print:bg-white">
        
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
        <header className="text-center mb-8 print:mb-4">
          <a
            href="https://www.apartmentcorp.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block transition-all duration-300 hover:scale-105 hover:drop-shadow-[0_0_18px_rgba(100,160,255,0.55)] print:pointer-events-none"
          >
            <img
              src="/manus-storage/AptCorpShimmer_refined_e40dbe01.gif"
              alt="ApartmentCorp"
              className="h-16 sm:h-20 w-auto filter drop-shadow-[0_2px_10px_rgba(255,255,255,0.15)] drop-shadow-[0_8px_24px_rgba(0,0,0,0.7)] print:h-[45pt] print:grayscale print:contrast-125"
            />
          </a>
          <h1 className="mt-2 text-lg sm:text-xl font-bold tracking-wider uppercase text-[#e8f0ff] drop-shadow-[0_2px_12px_rgba(50,120,255,0.4)] print:text-black print:shadow-none print:text-[12pt] print:mt-2">
            Inspector Operations Suite
          </h1>
          <div className="w-12 h-[2px] bg-gradient-to-r from-blue-600 via-blue-400 to-blue-600 rounded-full mx-auto mt-2 print:bg-blue-700 print:w-[40pt] print:h-[1.5px]" />
        </header>

        {/* ── Four-Button Tab Navigation ── */}
        <div className="max-w-[820px] mx-auto mb-6 grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950/45 border border-white/8 p-1.5 rounded-xl print:hidden">
          <button
            onClick={() => setActiveRecordTab("hqs")}
            className={`py-2 px-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-150 ${
              activeTab === "hqs" 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-950/40" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            HQS Checklist
          </button>
          <button
            onClick={() => setActiveRecordTab("make_ready")}
            className={`py-2 px-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-150 ${
              activeTab === "make_ready" 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-950/40" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            Make Ready
          </button>
          <button
            onClick={() => setActiveRecordTab("pre_move_out")}
            className={`py-2 px-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-150 ${
              activeTab === "pre_move_out" 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-950/40" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            Pre-Move-Out
          </button>
          <button
            onClick={() => setActiveRecordTab("charge_list")}
            className={`py-2 px-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-150 flex items-center justify-center gap-1 ${
              activeTab === "charge_list" 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-950/40" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <DollarSign className="h-3 w-3" />
            Charge List
          </button>
        </div>

        {/* ── Action Buttons (Top Bar) ── */}
        <div className="max-w-[820px] mx-auto mb-1 flex justify-between items-center gap-3 print:hidden">
          <div className="text-[10px] text-blue-300/50 font-medium">
            Progress is automatically saved. Overridden prices will save to local storage.
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={resetAll}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] border-red-500/30 hover:border-red-500/60 text-red-300 hover:text-white bg-red-950/10 hover:bg-red-900/20 transition-all"
            >
              <RefreshCw className="h-3 w-3" />
              Reset All
            </Button>
            <Button
              variant="outline"
              onClick={clearForm}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] border-slate-500/30 hover:border-slate-400/60 text-slate-400 hover:text-white bg-slate-800/20 hover:bg-slate-700/30 transition-all"
            >
              <X className="h-3 w-3" />
              Clear Form
            </Button>
            <Button
              onClick={exportCurrentTab}
              disabled={!!pdfExporting}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-400/45 bg-blue-600/18 text-blue-300 hover:bg-blue-600/32 hover:border-blue-400 hover:shadow-[0_0_14px_rgba(96,165,250,0.25)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 font-semibold text-[10px] disabled:opacity-50 disabled:cursor-wait"
            >
              {pdfExporting === 'current' ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Printer className="h-3 w-3" />}
              {pdfExporting === 'current' ? 'Generating...' : 'Export Current Tab'}
            </Button>
          </div>
        </div>
        {/* Export All buttons: pinned to far right */}
        <div className="max-w-[820px] mx-auto mb-3 flex justify-end gap-2 print:hidden">
          <Button
            onClick={exportAllFilled}
            disabled={!!pdfExporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-400/35 bg-emerald-600/15 text-emerald-300 hover:bg-emerald-600/28 hover:border-emerald-400 hover:shadow-[0_0_12px_rgba(52,211,153,0.2)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 font-semibold text-[10px] disabled:opacity-50 disabled:cursor-wait"
          >
            {pdfExporting === 'filled' ? <RefreshCw className="h-3 w-3 animate-spin" /> : <FileText className="h-3 w-3" />}
            {pdfExporting === 'filled' ? 'Generating...' : 'Export All - Filled'}
          </Button>
          <Button
            onClick={exportAllBlank}
            disabled={!!pdfExporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-400/30 bg-slate-600/15 text-slate-300 hover:bg-slate-600/30 hover:border-slate-400 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 font-semibold text-[10px] disabled:opacity-50 disabled:cursor-wait"
          >
            {pdfExporting === 'blank' ? <RefreshCw className="h-3 w-3 animate-spin" /> : <FileText className="h-3 w-3" />}
            {pdfExporting === 'blank' ? 'Generating...' : 'Export All - Blank'}
          </Button>
        </div>

        {/* ── Card Wrapper ── */}
        <main className="max-w-[820px] mx-auto bg-white/4 border border-white/9 rounded-2xl p-4 sm:p-6 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.5)] print:bg-white print:border-none print:shadow-none print:p-0">
          
          {/* Print Metadata Display (Only shown on PDF print) */}
          <div className="hidden print:block mb-4 pb-3 border-b border-gray-300">
            <table className="w-full text-[8pt] leading-tight">
              <tbody>
                <tr>
                  <td className="font-bold w-1/4">Building / Address:</td>
                  <td className="border-b border-gray-200">{building}</td>
                  <td className="font-bold pl-4 w-1/4">Inspector / Manager:</td>
                  <td className="border-b border-gray-200">{managerName}</td>
                </tr>
                <tr>
                  <td className="font-bold pt-1">Unit Number:</td>
                  <td className="pt-1 border-b border-gray-200">Unit {unit}</td>
                  <td className="font-bold pl-4 pt-1">Inspection Date:</td>
                  <td className="pt-1 border-b border-gray-200">{inspectionDate}</td>
                </tr>
                <tr>
                  <td className="font-bold pt-1">Document Type:</td>
                  <td colSpan={3} className="pt-1 border-b border-gray-200">
                    {activeTab === "hqs" ? "HQS Fail Inspections Checklist" :
                     activeTab === "make_ready" ? "Make Ready Checklist" :
                     activeTab === "pre_move_out" ? "Pre-Move-Out/Scheduling Inspection" :
                     "REPAIR / REPLACEMENT / CLEANING CHARGE LIST"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* ── Metadata / Location Inputs ── */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5 pb-4 border-b border-white/8 print:hidden">
            {/* Building */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold uppercase tracking-wider text-blue-300/70">
                Building
              </label>
              <div className="relative h-8">
                <Building className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-400/60 pointer-events-none" />
                <select
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  className={`h-full w-full pl-8 pr-3 bg-slate-950/60 border border-white/10 rounded-lg text-xs focus:outline-none focus:border-blue-400/60 transition-all appearance-none cursor-pointer ${building ? 'text-white' : 'text-slate-500'}`}
                >
                  <option value="" className="bg-slate-950 text-slate-400">Select building...</option>
                  {PROPERTIES_DIRECTORY.map((p) => (
                    <option key={p.name} value={p.name} className="bg-slate-950 text-white">{p.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Unit */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold uppercase tracking-wider text-blue-300/70">
                Unit Number
              </label>
              <div className="relative h-8">
                <Hash className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-400/60 pointer-events-none" />
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
                  placeholder="e.g. 101"
                  className="h-full w-full pl-8 pr-3 bg-slate-950/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all"
                />
              </div>
            </div>

            {/* Manager */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold uppercase tracking-wider text-blue-300/70">
                Inspector / Manager
              </label>
              <div className="relative h-8">
                <User className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-400/60 pointer-events-none" />
                <input
                  type="text"
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
                  placeholder="Name"
                  className="h-full w-full pl-8 pr-3 bg-slate-950/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all"
                />
              </div>
            </div>

            {/* Date */}
            <div className="flex flex-col gap-1">
              <label className="text-[9px] font-bold uppercase tracking-wider text-blue-300/70">
                Inspection Date &amp; Time
              </label>
              <div className="relative h-8">
                <button
                  type="button"
                  onClick={() => setShowDatePicker(v => !v)}
                  className="h-full w-full flex items-center pl-8 pr-3 bg-slate-950/40 border border-white/10 rounded-lg text-xs focus:outline-none focus:border-blue-400/60 transition-all hover:border-blue-400/40 text-left"
                >
                  <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-400/60 pointer-events-none" />
                  <span className={`truncate ${inspectionDate ? 'text-white' : 'text-slate-500'}`}>{inspectionDate || "Select date & time"}</span>
                </button>
                {showDatePicker && (
                  <div className="absolute z-50 top-full left-0 mt-1 bg-slate-900 border border-white/15 rounded-xl shadow-2xl p-3 min-w-[240px]">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-blue-300/70 mb-2">Select Date &amp; Time</div>
                    <input
                      type="datetime-local"
                      value={datePickerValue}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDatePickerValue(val);
                        if (val) {
                          const d = new Date(val);
                          setInspectionDate(
                            d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" }) +
                            " " + d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
                          );
                        }
                      }}
                      className="w-full bg-slate-800 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-400/60 [color-scheme:dark]"
                    />
                    <div className="flex justify-between mt-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const now = new Date();
                          const pad = (n: number) => String(n).padStart(2, "0");
                          const v = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
                          setDatePickerValue(v);
                          setInspectionDate(
                            now.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" }) +
                            " " + now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
                          );
                          setShowDatePicker(false);
                        }}
                        className="flex-1 text-[10px] py-1 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-300 transition-colors"
                      >
                        Now
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDatePicker(false)}
                        className="flex-1 text-[10px] py-1 rounded-md bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 border border-blue-400/30 transition-colors"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── Sleek Progress Bar ── */}
          <div className="mb-5 bg-slate-950/30 border border-white/5 rounded-xl p-3.5 print:hidden">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[9px] font-bold uppercase tracking-wider text-blue-300/80">
                Current Progress
              </span>
              <span className="text-xs font-extrabold text-blue-400">
                {completedItemsCount} / {totalItemsCount} Completed ({progressPercent}%)
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-900/60 rounded-full overflow-hidden border border-white/5">
              <div
                className="h-full bg-gradient-to-r from-blue-600 via-blue-400 to-emerald-400 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* ── TAB 1: HQS FAIL CHECKLIST ── */}
          {activeTab === "hqs" && (
            <div className="print:text-black">
              {/* Add Custom Item Form */}
              <form onSubmit={addCustomItem} className="mb-4 flex gap-2 print:hidden">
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
                  Add
                </Button>
              </form>

              {/* Emergency Section */}
              <section className="mb-4 print:mb-2">
                <div className="inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full mb-2 bg-red-600/20 border border-red-500/30 text-red-300 print:bg-white print:border-none print:text-black print:font-bold print:text-[8.5pt] print:p-0 print:mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 print:hidden" />
                  24-Hour Emergency Repair Items
                </div>

                <ul className="flex flex-col gap-1.5 list-none print:gap-1">
                  {hqsEmergencyItems.map((item) => {
                    const timestamp = checkedTimestamps[item.id];
                    const isChecked = !!timestamp;
                    return (
                      <li
                        key={item.id}
                        onClick={() => toggleItem(item.id)}
                        className={`flex items-start gap-3 p-2 px-3 rounded-lg bg-white/2 border border-white/5 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/5 print:hover:bg-white print:hover:border-gray-300 print:cursor-default print:bg-white print:border-gray-200 print:p-1.5 print:gap-2 print:break-inside-avoid ${
                          isChecked ? "bg-blue-600/8 border-blue-400/20" : ""
                        }`}
                      >
                        <div
                          className={`flex-shrink-0 w-4 h-4 rounded relative mt-0.5 transition-all duration-200 print:w-[10pt] print:h-[10pt] print:rounded-sm print:bg-white print:border-[1.2px] print:border-gray-700 print:shadow-none ${
                            isChecked
                              ? "bg-blue-600 border-blue-400"
                              : "bg-slate-900 border-blue-400/20"
                          }`}
                        >
                          {isChecked && <div className="absolute inset-1 bg-black rounded-sm print:bg-gray-700 print:inset-[1.5px]" />}
                        </div>
                        <div className="flex-grow flex flex-col">
                          <div className="flex items-start gap-1.5">
                            <span className="mt-0.5 print:hidden">{getCategoryIcon(item.category)}</span>
                            <span className={`text-xs leading-relaxed text-[#c7d8f5] print:text-black print:text-[8.5pt] print:leading-tight ${isChecked ? "line-through text-blue-300/40" : ""}`}>
                              {item.strongPrefix && <strong className="text-[#e2ecff] font-semibold mr-1 print:text-black">{item.strongPrefix}</strong>}
                              {item.text}
                            </span>
                          </div>
                          {isChecked && (
                            <div className="flex items-center gap-1 text-[8px] text-emerald-400/60 ml-5 print:text-gray-500 print:text-[7pt] print:ml-0">
                              <Clock className="h-2 w-2" />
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
              <section className="mb-4 print:mb-2">
                <div className="inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full mb-2 bg-blue-600/20 border border-blue-400/25 text-blue-300 print:bg-white print:border-none print:text-black print:font-bold print:text-[8.5pt] print:p-0 print:mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 print:hidden" />
                  Non-Emergency Items
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 list-none print:grid-cols-1 print:gap-1">
                  {hqsNonEmergencyItems.map((item) => {
                    const timestamp = checkedTimestamps[item.id];
                    const isChecked = !!timestamp;
                    return (
                      <li
                        key={item.id}
                        onClick={() => toggleItem(item.id)}
                        className={`flex items-start gap-3 p-2 px-3 rounded-lg bg-white/2 border border-white/5 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/5 print:hover:bg-white print:hover:border-gray-300 print:cursor-default print:bg-white print:border-gray-200 print:p-1.5 print:gap-2 print:break-inside-avoid ${
                          isChecked ? "bg-blue-600/8 border-blue-400/20" : ""
                        }`}
                      >
                        <div
                          className={`flex-shrink-0 w-4 h-4 rounded relative mt-0.5 transition-all duration-200 print:w-[10pt] print:h-[10pt] print:rounded-sm print:bg-white print:border-[1.2px] print:border-gray-700 print:shadow-none ${
                            isChecked
                              ? "bg-blue-600 border-blue-400"
                              : "bg-slate-900 border-blue-400/20"
                          }`}
                        >
                          {isChecked && <div className="absolute inset-1 bg-black rounded-sm print:bg-gray-700 print:inset-[1.5px]" />}
                        </div>
                        <div className="flex-grow flex flex-col">
                          <div className="flex items-start gap-1.5">
                            <span className="mt-0.5 print:hidden">{getCategoryIcon(item.category)}</span>
                            <span className={`text-xs leading-relaxed text-[#c7d8f5] print:text-black print:text-[8pt] print:leading-tight ${isChecked ? "line-through text-blue-300/40" : ""}`}>
                              {item.strongPrefix && <strong className="text-[#e2ecff] font-semibold mr-1 print:text-black">{item.strongPrefix}</strong>}
                              {item.text}
                            </span>
                          </div>
                          {isChecked && (
                            <div className="flex items-center gap-1 text-[8px] text-emerald-400/60 ml-5 print:text-gray-500 print:text-[7pt] print:ml-0">
                              <Clock className="h-2 w-2" />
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
                <section className="print:break-inside-avoid">
                  <div className="inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full mb-2 bg-emerald-600/20 border border-emerald-400/25 text-emerald-300 print:bg-white print:border-none print:text-black print:font-bold print:text-[8.5pt] print:p-0 print:mb-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 print:hidden" />
                    Custom Items
                  </div>

                  <ul className="flex flex-col gap-1.5 list-none print:gap-1">
                    {customItems.map((item) => {
                      const timestamp = checkedTimestamps[item.id];
                      const isChecked = !!timestamp;
                      return (
                        <li
                          key={item.id}
                          onClick={() => toggleItem(item.id)}
                          className={`group flex items-start gap-3 p-2 px-3 rounded-lg bg-white/2 border border-white/5 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/5 print:hover:bg-white print:hover:border-gray-300 print:cursor-default print:bg-white print:border-gray-200 print:p-1.5 print:gap-2 ${
                            isChecked ? "bg-blue-600/8 border-blue-400/20" : ""
                          }`}
                        >
                          <div
                            className={`flex-shrink-0 w-4 h-4 rounded relative mt-0.5 transition-all duration-200 print:w-[10pt] print:h-[10pt] print:rounded-sm print:bg-white print:border-[1.2px] print:border-gray-700 print:shadow-none ${
                              isChecked
                                ? "bg-blue-600 border-blue-400"
                                : "bg-slate-900 border-blue-400/20"
                            }`}
                          >
                            {isChecked && <div className="absolute inset-1 bg-black rounded-sm print:bg-gray-700 print:inset-[1.5px]" />}
                          </div>
                          <div className="flex-grow flex flex-col">
                            <div className="flex items-start gap-1.5">
                              <span className="mt-0.5 print:hidden">{getCategoryIcon(item.category)}</span>
                              <span className={`text-xs leading-relaxed text-[#c7d8f5] print:text-black print:text-[8pt] print:leading-tight ${isChecked ? "line-through text-blue-300/40" : ""}`}>
                                {item.text}
                              </span>
                            </div>
                            {isChecked && (
                              <div className="flex items-center gap-1 text-[8px] text-emerald-400/60 ml-5 print:text-gray-500 print:text-[7pt] print:ml-0">
                                <Clock className="h-2 w-2" />
                                <span>{timestamp}</span>
                              </div>
                            )}
                          </div>
                          <button
                            onClick={(e) => removeCustomItem(item.id, e)}
                            className="opacity-0 group-hover:opacity-100 text-red-400/70 hover:text-red-400 p-1 rounded hover:bg-red-500/10 transition-all print:hidden"
                          >
                            <Trash2 className="h-3 w-3" />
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print:grid-cols-1 print:gap-3">
              {makeReadyItems.map((section) => (
                <section key={section.id} className="bg-slate-950/20 border border-white/5 rounded-xl p-3.5 print:bg-white print:border-gray-300 print:p-2.5 print:break-inside-avoid">
                  <div className="flex items-center gap-1.5 mb-2 border-b border-white/10 pb-1.5 print:border-gray-300">
                    {getCategoryIcon(section.category)}
                    <h3 className="text-[11px] font-bold text-white tracking-wider uppercase print:text-black print:text-[8.5pt]">
                      {section.title}
                    </h3>
                  </div>

                  <ul className="flex flex-col gap-1.5">
                    {section.items.map((subItem, index) => {
                      const itemId = `${section.id}_${index}`;
                      const currentStatus = makeReadyStatus[itemId] || "";
                      const timestamp = checkedTimestamps[itemId];

                      return (
                        <li 
                          key={itemId}
                          className="flex items-center justify-between gap-2 p-1.5 px-2 rounded bg-white/2 border border-white/5 print:bg-white print:border-gray-100 print:p-1"
                        >
                          <div className="flex-grow truncate">
                            <span className="text-xs text-slate-200 print:text-black print:text-[8pt] truncate block">
                              {subItem}
                            </span>
                            {timestamp && (
                              <div className="text-[7px] text-emerald-400/60 flex items-center gap-0.5 print:hidden">
                                <Clock className="h-1.5 w-1.5" />
                                <span className="truncate">{timestamp}</span>
                              </div>
                            )}
                          </div>

                          {/* Status buttons: OK, R/R, CLEAN */}
                          <div className="flex gap-1 flex-shrink-0 print:hidden">
                            <button
                              type="button"
                              onClick={() => handleMakeReadyStatus(itemId, "OK")}
                              className={`px-2 py-0.5 rounded-[3px] text-[8px] font-extrabold transition-all ${
                                currentStatus === "OK"
                                  ? "bg-emerald-600 text-white"
                                  : "bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-white/5"
                              }`}
                            >
                              OK
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMakeReadyStatus(itemId, "RR")}
                              className={`px-2 py-0.5 rounded-[3px] text-[8px] font-extrabold transition-all ${
                                currentStatus === "RR"
                                  ? "bg-amber-600 text-white"
                                  : "bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-white/5"
                              }`}
                            >
                              R/R
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMakeReadyStatus(itemId, "CLEAN")}
                              className={`px-2 py-0.5 rounded-[3px] text-[8px] font-extrabold transition-all ${
                                currentStatus === "CLEAN"
                                  ? "bg-blue-600 text-white"
                                  : "bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-white/5"
                              }`}
                            >
                              CLN
                            </button>
                          </div>

                          {/* Printed Status Indicators */}
                          <div className="hidden print:flex gap-2 text-[7pt] flex-shrink-0">
                            <span className="flex items-center gap-0.5">
                              <span className={`w-2.5 h-2.5 border border-black rounded-sm inline-block ${currentStatus === "OK" ? "bg-gray-400" : ""}`} /> OK
                            </span>
                            <span className="flex items-center gap-0.5">
                              <span className={`w-2.5 h-2.5 border border-black rounded-sm inline-block ${currentStatus === "RR" ? "bg-gray-400" : ""}`} /> R/R
                            </span>
                            <span className="flex items-center gap-0.5">
                              <span className={`w-2.5 h-2.5 border border-black rounded-sm inline-block ${currentStatus === "CLEAN" ? "bg-gray-400" : ""}`} /> CLN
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
                    <tr className="border-b border-white/10 text-[9px] font-bold uppercase tracking-wider text-blue-300/80 print:border-gray-400 print:text-black print:text-[7.5pt]">
                      <th className="py-2 w-1/3">Work Needed / Item</th>
                      <th className="py-2 px-1 w-1/6">Status</th>
                      <th className="py-2 px-1 w-1/6">Est. Date</th>
                      <th className="py-2 px-1 w-1/6">Vendor</th>
                      <th className="py-2 px-1 w-1/4">Comments / Description</th>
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
                          <td className="py-2 pr-2">
                            <div className="font-semibold text-xs text-slate-200 print:text-black print:text-[8pt]">
                              {item.label}
                            </div>
                            <div className="text-[9px] text-slate-500 print:text-gray-600 print:text-[7pt]">
                              {item.desc}
                            </div>
                            {timestamp && (
                              <div className="text-[7px] text-emerald-400/60 flex items-center gap-0.5 print:hidden">
                                <Clock className="h-1.5 w-1.5" />
                                <span>{timestamp}</span>
                              </div>
                            )}
                          </td>

                          {/* Work Needed select dropdown */}
                          <td className="py-2 px-1 print:py-1">
                            <select
                              value={state.needed}
                              onChange={(e) => handlePreMoveOutChange(item.id, "needed", e.target.value)}
                              className="w-full bg-slate-950/40 border border-white/10 rounded px-1 py-0.5 text-[10px] text-white focus:outline-none focus:border-blue-400/50 print:bg-white print:border-gray-300 print:text-black print:text-[7.5pt]"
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
                          <td className="py-2 px-1 print:py-1">
                            <input
                              type="text"
                              placeholder="MM/DD"
                              value={state.date}
                              onChange={(e) => handlePreMoveOutChange(item.id, "date", e.target.value)}
                              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
                              className="w-full bg-slate-950/40 border border-white/10 rounded px-1 py-0.5 text-[10px] text-white focus:outline-none focus:border-blue-400/50 placeholder-slate-600 print:bg-white print:border-gray-300 print:text-black print:text-[7.5pt]"
                            />
                          </td>

                          {/* Vendor input */}
                          <td className="py-2 px-1 print:py-1">
                            <input
                              type="text"
                              placeholder="Vendor"
                              value={state.vendor}
                              onChange={(e) => handlePreMoveOutChange(item.id, "vendor", e.target.value)}
                              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
                              className="w-full bg-slate-950/40 border border-white/10 rounded px-1 py-0.5 text-[10px] text-white focus:outline-none focus:border-blue-400/50 placeholder-slate-600 print:bg-white print:border-gray-300 print:text-black print:text-[7.5pt]"
                            />
                          </td>

                          {/* Comments text field */}
                          <td className="py-2 px-1 print:py-1">
                            <input
                              type="text"
                              placeholder="Notes..."
                              value={state.comments}
                              onChange={(e) => handlePreMoveOutChange(item.id, "comments", e.target.value)}
                              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
                              className="w-full bg-slate-950/40 border border-white/10 rounded px-1 py-0.5 text-[10px] text-white focus:outline-none focus:border-blue-400/50 placeholder-slate-600 print:bg-white print:border-gray-300 print:text-black print:text-[7.5pt]"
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

          {/* ── TAB 4: REPAIR/REPLACEMENT/CLEANING CHARGE LIST ── */}
          {activeTab === "charge_list" && (
            <div className="print:text-black">
              
              <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-blue-600/10 border border-blue-500/20 rounded-xl p-4 print:hidden">
                <div className="text-xs text-slate-300">
                  <div className="font-bold text-white mb-1 flex items-center gap-1">
                    <Edit3 className="h-3.5 w-3.5 text-blue-400" />
                    Manager Mode: Customize & Tally Charges
                  </div>
                  Click any price field directly to change the rate. **Check the boxes to the right** to tally up a total estimate for this unit!
                </div>
                
                {/* Total Charges Tally Card */}
                <div className="flex-shrink-0 w-full sm:w-auto bg-slate-950/60 border border-emerald-500/30 rounded-xl p-3 px-5 flex flex-col items-center justify-center">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Total Checked Charges</span>
                  <span className="text-2xl font-black text-emerald-400 tracking-tight">
                    ${totalCheckedCharges.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* PDF Print Total Header (Visible on print only) */}
              <div className="hidden print:flex justify-between items-center mb-4 p-2 bg-gray-100 border border-gray-300 rounded text-[9pt] font-bold">
                <span>ESTIMATED CHARGES REPORT</span>
                <span className="text-[10pt] text-black">TOTAL ESTIMATE: ${totalCheckedCharges.toFixed(2)}</span>
              </div>

              {/* 2-Column Responsive Grid on Screen, strict 2-Column layout on PDF Print */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:grid-cols-2 print:gap-x-4 print:gap-y-2 print:text-[7.5pt]">
                {DEFAULT_CHARGE_CATEGORIES.map((cat, idx) => (
                  <div 
                    key={cat.category} 
                    className={`bg-slate-950/20 border border-white/5 rounded-xl p-3.5 print:bg-white print:border-gray-300 print:p-2 print:rounded-md print:break-inside-avoid ${
                      idx === DEFAULT_CHARGE_CATEGORIES.length - 1 ? "md:col-span-2 print:col-span-2" : ""
                    }`}
                  >
                    <h3 className="text-xs font-bold text-white tracking-wider uppercase border-b border-white/10 pb-1.5 mb-2.5 flex items-center gap-1.5 print:text-black print:border-gray-300 print:text-[8pt] print:pb-1 print:mb-1.5">
                      <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
                      {cat.category}
                    </h3>

                    <div className="flex flex-col gap-1.5">
                      {cat.items.map((item) => {
                        const currentPrice = chargeListPrices[item.id] !== undefined ? chargeListPrices[item.id] : item.price;
                        const isChecked = chargeListChecked[item.id] || false;
                        
                        return (
                          <div 
                            key={item.id}
                            className={`flex items-center justify-between gap-2 p-1 px-2 rounded border transition-all print:bg-white print:border-none print:p-0.5 ${
                              isChecked 
                                ? "bg-emerald-500/10 border-emerald-500/30 text-white" 
                                : "bg-white/2 hover:bg-white/4 border-white/4 text-slate-300"
                            }`}
                          >
                            <span className="text-xs print:text-black print:text-[7.5pt] truncate">
                              {item.name}
                            </span>

                            {/* Controls container */}
                            <div className="flex items-center gap-2 flex-shrink-0">
                              {/* Editable price input on screen, clean text display on PDF */}
                              <input
                                type="text"
                                value={currentPrice}
                                onChange={(e) => handlePriceChange(item.id, e.target.value)}
                                onBlur={(e) => formatAsCurrency(item.id, e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    formatAsCurrency(item.id, (e.target as HTMLInputElement).value);
                                    // Defer blur so state update completes first
                                    setTimeout(() => (e.target as HTMLInputElement).blur(), 0);
                                  }
                                }}
                                className="w-20 sm:w-24 text-right bg-slate-950/60 border border-white/8 rounded px-1.5 py-0.5 text-xs text-emerald-400 font-semibold focus:outline-none focus:border-emerald-400/50 print:hidden"
                              />
                              <span className="hidden print:inline text-right font-bold text-black text-[7.5pt]">
                                {currentPrice} {isChecked ? "✓" : ""}
                              </span>

                              {/* Checkbox to the right of each number */}
                              <button
                                type="button"
                                onClick={() => toggleChargeItem(item.id)}
                                className={`w-5 h-5 rounded flex items-center justify-center border transition-all duration-150 print:hidden ${
                                  isChecked
                                    ? "bg-emerald-500 border-emerald-400 text-white shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                                    : "bg-slate-950/60 border-white/20 text-transparent hover:border-emerald-500/50"
                                }`}
                              >
                                <Check className="h-3 w-3 stroke-[3]" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Signature Blocks (Only shown on PDF Print) */}
              <div className="hidden print:grid grid-cols-2 gap-8 mt-6 pt-4 border-t border-gray-300 text-[8pt]">
                <div className="flex flex-col gap-8">
                  <div className="border-b border-black h-8" />
                  <div className="flex justify-between font-bold">
                    <span>Signature - Lessee</span>
                    <span>Date</span>
                  </div>
                </div>
                <div className="flex flex-col gap-8">
                  <div className="border-b border-black h-8" />
                  <div className="flex justify-between font-bold">
                    <span>Signature - Lessor</span>
                    <span>Date</span>
                  </div>
                </div>
              </div>

            </div>
          )}

        </main>

        {/* ── Footer ── */}
        <footer className="text-center mt-10 text-xs text-blue-300/40 tracking-wider print:text-gray-500 print:mt-4 print:border-t print:border-gray-200 print:pt-2">
          &copy; ApartmentCorp &mdash; Inspector Operations Suite &mdash; Test3
        </footer>
      </div>

      {/* ── BLANK ALL TABS PRINT SECTION (only rendered when printBlankAll is true) ── */}
      {printBlankAll && (
        <div id="blank-all-print" style={{ display: "none" }}>

          {/* ── PAGE 1: HQS CHECKLIST (BLANK) ── */}
          <div style={{ pageBreakAfter: "always" }}>
            <div style={{ borderBottom: "1px solid #ccc", marginBottom: 8, paddingBottom: 6 }}>
              <table style={{ width: "100%", fontSize: "8pt" }}><tbody>
                <tr>
                  <td style={{ fontWeight: "bold", width: "25%" }}>Building / Address:</td>
                  <td style={{ borderBottom: "1px solid #ddd", width: "25%" }}>&nbsp;</td>
                  <td style={{ fontWeight: "bold", paddingLeft: 16, width: "25%" }}>Inspector / Manager:</td>
                  <td style={{ borderBottom: "1px solid #ddd" }}>&nbsp;</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold", paddingTop: 4 }}>Unit Number:</td>
                  <td style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>&nbsp;</td>
                  <td style={{ fontWeight: "bold", paddingLeft: 16, paddingTop: 4 }}>Inspection Date:</td>
                  <td style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>&nbsp;</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold", paddingTop: 4 }}>Document Type:</td>
                  <td colSpan={3} style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>HQS Fail Inspections Checklist</td>
                </tr>
              </tbody></table>
            </div>
            <div style={{ marginBottom: 6 }}>
              <div style={{ fontWeight: "bold", fontSize: "8.5pt", marginBottom: 4 }}>24-Hour Emergency Repair Items</div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "1fr", gap: 3 }}>
                {hqsEmergencyItems.map(item => (
                  <li key={item.id} style={{ display: "flex", alignItems: "flex-start", gap: 6, padding: "3px 4px", border: "1px solid #ddd", borderRadius: 3 }}>
                    <span style={{ flexShrink: 0, width: 10, height: 10, border: "1.2px solid #555", borderRadius: 2, display: "inline-block", marginTop: 2 }} />
                    <span style={{ fontSize: "8.5pt" }}>{item.strongPrefix && <strong>{item.strongPrefix} </strong>}{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div style={{ fontWeight: "bold", fontSize: "8.5pt", marginBottom: 4 }}>Non-Emergency Items</div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3 }}>
                {hqsNonEmergencyItems.map(item => (
                  <li key={item.id} style={{ display: "flex", alignItems: "flex-start", gap: 6, padding: "3px 4px", border: "1px solid #ddd", borderRadius: 3 }}>
                    <span style={{ flexShrink: 0, width: 10, height: 10, border: "1.2px solid #555", borderRadius: 2, display: "inline-block", marginTop: 2 }} />
                    <span style={{ fontSize: "8pt" }}>{item.strongPrefix && <strong>{item.strongPrefix} </strong>}{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
            {/* Signature lines for HQS blank page */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, marginTop: 16, paddingTop: 10, borderTop: "1px solid #ccc", fontSize: "8pt" }}>
              <div><div style={{ borderBottom: "1px solid black", height: 24, marginBottom: 4 }} /><div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}><span>Signature - Inspector</span><span>Date</span></div></div>
              <div><div style={{ borderBottom: "1px solid black", height: 24, marginBottom: 4 }} /><div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}><span>Signature - Manager</span><span>Date</span></div></div>
            </div>
          </div>

          {/* ── PAGE 2: MAKE READY CHECKLIST (BLANK) ── */}
          <div style={{ pageBreakAfter: "always" }}>
            <div style={{ borderBottom: "1px solid #ccc", marginBottom: 8, paddingBottom: 6 }}>
              <table style={{ width: "100%", fontSize: "8pt" }}><tbody>
                <tr>
                  <td style={{ fontWeight: "bold", width: "25%" }}>Building / Address:</td>
                  <td style={{ borderBottom: "1px solid #ddd", width: "25%" }}>&nbsp;</td>
                  <td style={{ fontWeight: "bold", paddingLeft: 16, width: "25%" }}>Inspector / Manager:</td>
                  <td style={{ borderBottom: "1px solid #ddd" }}>&nbsp;</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold", paddingTop: 4 }}>Unit Number:</td>
                  <td style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>&nbsp;</td>
                  <td style={{ fontWeight: "bold", paddingLeft: 16, paddingTop: 4 }}>Inspection Date:</td>
                  <td style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>&nbsp;</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold", paddingTop: 4 }}>Document Type:</td>
                  <td colSpan={3} style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>Make Ready Checklist</td>
                </tr>
              </tbody></table>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {makeReadyItems.map(section => (
                <div key={section.id} style={{ border: "1px solid #ccc", borderRadius: 4, padding: "6px 8px", breakInside: "avoid" }}>
                  <div style={{ fontWeight: "bold", fontSize: "8.5pt", borderBottom: "1px solid #ddd", paddingBottom: 3, marginBottom: 4 }}>{section.title}</div>
                  <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                    {section.items.map((subItem, i) => (
                      <li key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "8pt", padding: "1px 2px" }}>
                        <span style={{ flex: 1 }}>{subItem}</span>
                        <span style={{ display: "flex", gap: 6, flexShrink: 0, fontSize: "7pt" }}>
                          <span style={{ display: "flex", alignItems: "center", gap: 2 }}><span style={{ width: 9, height: 9, border: "1px solid #333", display: "inline-block", borderRadius: 1 }} /> OK</span>
                          <span style={{ display: "flex", alignItems: "center", gap: 2 }}><span style={{ width: 9, height: 9, border: "1px solid #333", display: "inline-block", borderRadius: 1 }} /> R/R</span>
                          <span style={{ display: "flex", alignItems: "center", gap: 2 }}><span style={{ width: 9, height: 9, border: "1px solid #333", display: "inline-block", borderRadius: 1 }} /> CLN</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* ── PAGE 3: PRE-MOVE-OUT (BLANK) ── */}
          <div style={{ pageBreakAfter: "always" }}>
            <div style={{ borderBottom: "1px solid #ccc", marginBottom: 8, paddingBottom: 6 }}>
              <table style={{ width: "100%", fontSize: "8pt" }}><tbody>
                <tr>
                  <td style={{ fontWeight: "bold", width: "25%" }}>Building / Address:</td>
                  <td style={{ borderBottom: "1px solid #ddd", width: "25%" }}>&nbsp;</td>
                  <td style={{ fontWeight: "bold", paddingLeft: 16, width: "25%" }}>Inspector / Manager:</td>
                  <td style={{ borderBottom: "1px solid #ddd" }}>&nbsp;</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold", paddingTop: 4 }}>Unit Number:</td>
                  <td style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>&nbsp;</td>
                  <td style={{ fontWeight: "bold", paddingLeft: 16, paddingTop: 4 }}>Inspection Date:</td>
                  <td style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>&nbsp;</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold", paddingTop: 4 }}>Document Type:</td>
                  <td colSpan={3} style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>Pre-Move-Out / Scheduling Inspection</td>
                </tr>
              </tbody></table>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8pt" }}>
              <thead>
                <tr style={{ borderBottom: "1.5px solid #999", fontSize: "7.5pt", fontWeight: "bold", textTransform: "uppercase" }}>
                  <th style={{ padding: "4px 4px 4px 0", width: "28%", textAlign: "left" }}>Work Needed / Item</th>
                  <th style={{ padding: "4px 2px", width: "14%", textAlign: "left" }}>Status</th>
                  <th style={{ padding: "4px 2px", width: "14%", textAlign: "left" }}>Est. Date</th>
                  <th style={{ padding: "4px 2px", width: "18%", textAlign: "left" }}>Vendor</th>
                  <th style={{ padding: "4px 2px", width: "26%", textAlign: "left" }}>Comments / Description</th>
                </tr>
              </thead>
              <tbody>
                {preMoveOutItems.map(item => (
                  <tr key={item.id} style={{ borderBottom: "1px solid #e5e5e5" }}>
                    <td style={{ padding: "4px 4px 4px 0" }}>
                      <div style={{ fontWeight: "600", fontSize: "8pt" }}>{item.label}</div>
                      <div style={{ fontSize: "7pt", color: "#666" }}>{item.desc}</div>
                    </td>
                    <td style={{ padding: "4px 2px" }}><div style={{ width: "100%", height: 14, borderBottom: "1px solid #bbb" }} /></td>
                    <td style={{ padding: "4px 2px" }}><div style={{ width: "100%", height: 14, borderBottom: "1px solid #bbb" }} /></td>
                    <td style={{ padding: "4px 2px" }}><div style={{ width: "100%", height: 14, borderBottom: "1px solid #bbb" }} /></td>
                    <td style={{ padding: "4px 2px" }}><div style={{ width: "100%", height: 14, borderBottom: "1px solid #bbb" }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Signature lines for Pre-Move-Out blank page */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, marginTop: 16, paddingTop: 10, borderTop: "1px solid #ccc", fontSize: "8pt" }}>
              <div><div style={{ borderBottom: "1px solid black", height: 24, marginBottom: 4 }} /><div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}><span>Signature - Inspector</span><span>Date</span></div></div>
              <div><div style={{ borderBottom: "1px solid black", height: 24, marginBottom: 4 }} /><div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}><span>Signature - Manager</span><span>Date</span></div></div>
            </div>
          </div>

          {/* ── PAGE 4: CHARGE LIST (BLANK) ── */}
          <div>
            <div style={{ borderBottom: "1px solid #ccc", marginBottom: 8, paddingBottom: 6 }}>
              <table style={{ width: "100%", fontSize: "8pt" }}><tbody>
                <tr>
                  <td style={{ fontWeight: "bold", width: "25%" }}>Building / Address:</td>
                  <td style={{ borderBottom: "1px solid #ddd", width: "25%" }}>&nbsp;</td>
                  <td style={{ fontWeight: "bold", paddingLeft: 16, width: "25%" }}>Inspector / Manager:</td>
                  <td style={{ borderBottom: "1px solid #ddd" }}>&nbsp;</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold", paddingTop: 4 }}>Unit Number:</td>
                  <td style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>&nbsp;</td>
                  <td style={{ fontWeight: "bold", paddingLeft: 16, paddingTop: 4 }}>Inspection Date:</td>
                  <td style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>&nbsp;</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: "bold", paddingTop: 4 }}>Document Type:</td>
                  <td colSpan={3} style={{ borderBottom: "1px solid #ddd", paddingTop: 4 }}>Repair / Replacement / Cleaning Charge List</td>
                </tr>
              </tbody></table>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px", fontSize: "7.5pt" }}>
              {DEFAULT_CHARGE_CATEGORIES.map((cat, idx) => (
                <div key={cat.category} style={{ border: "1px solid #ccc", borderRadius: 3, padding: "5px 7px", breakInside: "avoid", gridColumn: idx === DEFAULT_CHARGE_CATEGORIES.length - 1 ? "1 / -1" : undefined }}>
                  <div style={{ fontWeight: "bold", fontSize: "8pt", borderBottom: "1px solid #ddd", paddingBottom: 3, marginBottom: 4 }}>{cat.category}</div>
                  {cat.items.map(item => (
                    <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1px 0", borderBottom: "1px dotted #eee" }}>
                      <span style={{ flex: 1 }}>{item.name}</span>
                      <span style={{ fontWeight: "bold", marginLeft: 8, whiteSpace: "nowrap" }}>{item.price}</span>
                      <span style={{ width: 10, height: 10, border: "1px solid #555", borderRadius: 2, display: "inline-block", marginLeft: 6, flexShrink: 0 }} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, marginTop: 20, paddingTop: 12, borderTop: "1px solid #ccc", fontSize: "8pt" }}>
              <div><div style={{ borderBottom: "1px solid black", height: 28, marginBottom: 4 }} /><div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}><span>Signature - Lessee</span><span>Date</span></div></div>
              <div><div style={{ borderBottom: "1px solid black", height: 28, marginBottom: 4 }} /><div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}><span>Signature - Lessor</span><span>Date</span></div></div>
            </div>
          </div>

        </div>
      )}

      {/* ── Global Compact Print Styles ── */}
      <style>{`
        @media print {
          @page {
            size: letter;
            margin: 0.25in 0.35in;
          }

          /* When printing blank-all, hide the normal app UI and show only blank forms */
          body.printing-blank-all aside,
          body.printing-blank-all header,
          body.printing-blank-all footer,
          body.printing-blank-all main,
          body.printing-blank-all .min-h-screen > div:not(#blank-all-print),
          body.printing-blank-all .min-h-screen > aside {
            display: none !important;
          }
          body.printing-blank-all #blank-all-print {
            display: block !important;
          }

          /* Normal export: hide UI chrome */
          aside,
          .print\\:hidden,
          form,
          select,
          input[type="text"]:not(.hidden),
          header .print\\:pointer-events-none,
          .md\\:hidden.print\\:hidden,
          .max-w-\\[820px\\].mx-auto.mb-6.grid,
          .max-w-\\[820px\\].mx-auto.mb-4.flex,
          .mb-5.bg-slate-950\\/30,
          .grid-cols-1.sm\\:grid-cols-3.gap-4 {
            display: none !important;
          }

          body, .min-h-screen {
            background: white !important;
            color: black !important;
            display: block !important;
          }

          main {
            background: white !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          .flex.items-center.justify-between,
          .flex.items-start.gap-3 {
            display: flex !important;
          }

          /* Tighten spacing for compact single-page printing */
          h1, h2, h3, p, li, tr, td, th {
            margin: 0 !important;
            line-height: 1.1 !important;
          }

          /* Non-emergency list in 2 columns */
          ul.grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 3px !important;
          }

          /* Make Ready: 2-column grid on print */
          .make-ready-print-grid {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 6px !important;
          }

          .print\\:break-inside-avoid {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          /* Scale down font sizes globally for tighter fit */
          * {
            font-size: 7.5pt;
          }

          /* Blank-all section is always block when printing-blank-all */
          #blank-all-print {
            display: block !important;
          }
        }
      `}</style>

    </div>
  );
}
