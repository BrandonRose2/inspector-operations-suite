import { Express, Request, Response } from "express";
import puppeteer from "puppeteer-core";
import { getEmployeeFromReq } from "./routers/employee";

const LOGO_B64 = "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";

// All 4 tab data (same as client-side constants)
const DEFAULT_CHARGE_CATEGORIES = [
  { category: "Bathroom Repairs", items: [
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
  ]},
  { category: "Kitchen & Appliances", items: [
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
  ]},
  { category: "Doors & Trim", items: [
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
  ]},
  { category: "Sheetrock Repairs (Painting Not Included)", items: [
    { id: "c_sr_1", name: "WALLS: 6\"×6\"", price: "$45.00" },
    { id: "c_sr_2", name: "WALLS: 1'×1'", price: "$85.00" },
    { id: "c_sr_3", name: "WALLS: 2'×2'", price: "$125.00" },
    { id: "c_sr_4", name: "WALLS: 3'×3'", price: "$185.00" },
    { id: "c_sr_5", name: "CEILING: 6\"×6\"", price: "$65.00" },
    { id: "c_sr_6", name: "CEILING: 1'×1'", price: "$100.00" },
    { id: "c_sr_7", name: "CEILING: 2'×2'", price: "$145.00" },
    { id: "c_sr_8", name: "CEILING: 3'×3'", price: "$200.00" },
    { id: "c_sr_9", name: "Writing on Walls (per sq. ft.)", price: "$8.00" },
  ]},
  { category: "Electrical & Lighting", items: [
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
  ]},
  { category: "Paint & Consumables", items: [
    { id: "c_paint_1", name: "White Semi-Gloss (Per Gallon)", price: "$47.00" },
    { id: "c_paint_2", name: "White Ceiling Paint (Per Gallon)", price: "$47.00" },
    { id: "c_paint_3", name: "Kiltz (Stain Remover) (Per Can)", price: "$20.00 per can" },
    { id: "c_paint_4", name: "Labor Charge Per Hour", price: "$100.00" },
  ]},
  { category: "General Maintenance & Unclogging", items: [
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
  ]},
  { category: "Violations & Fines", items: [
    { id: "c_fine_1", name: "Parking on Grass", price: "$75.00" },
    { id: "c_fine_2", name: "Parking in Fire Lanes", price: "$75.00" },
    { id: "c_fine_3", name: "Parking in \"No Parking\"", price: "$75.00" },
    { id: "c_fine_4", name: "Failure to Pay for Repairs in 30 Days", price: "$75.00" },
    { id: "c_fine_5", name: "Spray Violations", price: "N/A" },
  ]},
  { category: "Patio & Glass", items: [
    { id: "c_glass_1", name: "Broken Glass (Patio)", price: "$210.00 & Up" },
    { id: "c_glass_2", name: "Single Pane 34×76", price: "$260.00" },
    { id: "c_glass_3", name: "Double Pane 34×76", price: "$385.00" },
  ]},
  { category: "Cleaning Fees", items: [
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
  ]},
  { category: "Administrative & Keys", items: [
    { id: "c_admin_1", name: "Mail Box Key", price: "$25.00" },
    { id: "c_admin_2", name: "Keys (not returned)", price: "$60.00 each" },
    { id: "c_admin_3", name: "Per Gate Card", price: "N/A" },
    { id: "c_admin_4", name: "Per Gate Keys", price: "N/A" },
    { id: "c_admin_5", name: "Gate Repairs – Resident's Damage", price: "Full Charge of Repair" },
    { id: "c_admin_6", name: "Late Charge: Paying After 3rd", price: "$150.00" },
    { id: "c_admin_7", name: "Late Charge: Due For Each Day After 4th", price: "$15" },
    { id: "c_admin_8", name: "Eviction Filing Charges", price: "$TBD (+ $90 per additional adult)" },
  ]},
];

const HQS_EMERGENCY = [
  { id: "e1", label: "Smoke Detectors:", text: "Inoperable (including missing or bad batteries), missing or removed smoke detectors." },
  { id: "e2", label: "Utilities:", text: "Gas, Electric and/or Water not in Service." },
  { id: "e3", label: "Major Plumbing Leaks or Flooding.", text: "" },
  { id: "e4", label: "Egress & Emergency Exit:", text: "Ensure all hallways, doors, and pathways are completely free of blockages to guarantee safe, unobstructed exit from the unit in an emergency." },
];

const HQS_NON_EMERGENCY = [
  "Deteriorating paint surfaces (peeling, chipping, cracked, water damaged, etc.) or stained, cracked or buckling ceilings.",
  "Loose handrails (interior or exterior).",
  "Absence of a handrail where there are four or more consecutive steps.",
  "Absent or non-secured railings around a porch or balcony, which is 30 inches or more above the ground.",
  "Messy yards, grass not cut, trash, or other debris left on site or in the interior of the unit.",
  "Infestation of roaches, rodents, bed bugs, or other insects.",
  "Tuckpointing needed in foundation walls or other opening requiring caulking or sealing.",
  "Deficient door weather-stripping allowing unacceptable air infiltration in unit.",
  "Broken or cracked windows or torn screens (lower level only).",
  "Inoperable window (will not open or fully close).",
  "Windows without locks.",
  "Loose light fixtures, missing globes, missing or blown light bulbs and non-operative switches.",
  "Tripping hazards, such as torn carpet, vinyl, etc.",
  "Kitchen: Dirty stove burners or burners do not light on command.",
  "Gaps or unsealed openings beneath kitchen sinks or bathroom vanity sinks.",
  "Plumbing problems including leaks, broken or dripping faucets and running toilets.",
  "Loose toilets.",
  "No operable window or air ventilation fan in the bathroom.",
  "Loose electrical outlets, broken or missing outlet covers or electric wire connections not enclosed in junction boxes.",
  "Gaps in electrical fittings & circuit breaker boxes.",
  "Furnace or water heater flues not properly aligned and sealed at chimney.",
  "Slope of flue on water heater and furnace to ensure proper drafting and ventilation.",
  "Dirty furnace filter.",
  "Water heater discharge line leaking, missing, or not terminating approximately 6 inches from the floor.",
];

const MAKE_READY_ITEMS = [
  { title: "Approach to Apartment/Entryway", items: ["Sidewalks", "Apartment # Sign", "Threshold/Weather stripping", "Front Door", "Exterior Lights"] },
  { title: "Foyer", items: ["Ceiling light fixture working and clean"] },
  { title: "Bedroom 1", items: ["Light Fixtures", "Walls and Ceilings", "Flooring", "Carpet", "Outlets/including cable and phone", "Light Switches", "Windows/window sills", "Window Screens", "Blinds", "Baseboards/Cove base", "Door Stops/Hinge/Closers", "Ceiling Fans", "Interior Doors/Folding Doors"] },
  { title: "Bedroom 2 & 3", items: ["Light Fixtures", "Walls and Ceilings", "Flooring", "Carpet", "Outlets/including cable and phone", "Light Switches", "Windows/window sills", "Window Screens", "Blinds", "Baseboards/Cove base", "Door Stops/Hinge/Closers", "Interior Doors/Folding Doors", "Carport Roofs", "Light fixture", "Deck Surface", "Railings secure", "Exterior Paint"] },
  { title: "Laundry", items: ["Hoses/water supply shut off handles operable", "Dryer Vent clean out"] },
  { title: "Closets", items: ["Shelving", "Closet rods/racks"] },
  { title: "Trash out Apartment Home", items: ["Remove trash and items from each room - reference SOP 4905"] },
  { title: "Kitchen", items: ["Refrigerator - door gasket sealed", "Refrigerator - setting at 1", "Refrigerator grills/light/coils clean", "Icemaker", "Dishwasher (secured to cabinet)", "Disposer", "Range Top", "Range Elements", "Drip Pans", "Oven (anti-tip brackets installed)", "Microwave", "Vent Hood", "Counter Tops", "Cabinets", "Drawers", "Sink", "Supply lines", "Vegetable sprayer", "Faucets/Aerator/Handles", "GFCIs"] },
  { title: "Caulking", items: ["Sink stoppers/basket strainers"] },
  { title: "Bathrooms", items: ["Sinks", "Sink Faucets", "Sink Pop-Ups", "Handles and Index Buttons", "P-Trap", "Angle Stop", "Supply lines", "Bath/Shower surround or shower door", "Bath/Shower Faucets", "Showerheads", "Tub Drains", "Toilets", "Toilet Seats", "Supply Lines", "Mirrors/Clips", "Countertops", "Cabinets/Drawers", "Medicine Cabinet", "Shelving", "Bath Hardware", "GFCIs", "Caulking", "Exhaust Fan"] },
  { title: "Living Room", items: ["Outlets", "Blinds"] },
  { title: "Mechanical Room/Closet", items: ["Water Heater Temp", "Water Heater Leaks", "Water Heater pressure relief valve", "Water Lines", "Drain Lines", "Enclosure/Closet", "Venting"] },
  { title: "HVAC", items: ["Operation", "Air Circulation", "Thermostat/calibrate", "Check/Clean Evaporator Coil", "Condensate Pan", "Check/Clean Condenser Coil", "Condenser Fan Motor", "Furnace", "Check/Clean Baseboard Heaters", "Check/Clean Wall Heater", "Check/Clean all vents/registers", "Change Filters"] },
  { title: "Safety/Lock/Key", items: ["Peephole (160°) (clear)", "Passage Set", "Strike Plate (3\" screws)", "Window Latches", "Sliding Door Latches", "Sliding Door Pin", "Smoke Detectors", "Change/Rekey Lock", "Attic access panels locked", "Mail box locks and keys"] },
  { title: "Moisture & AMG", items: ["Inspect for Moisture & AMG", "If found, follow the \"SOP\": 4155 - Mold Prevention and Detection"] },
  { title: "Before Leaving Apartment", items: ["Add Enzymes to Drains", "Close Blinds/Turn Off Lights", "Set winter temperature to 68°-73°F", "Set summer temperature to 78°F", "Lock All Windows and Doors"] },
];

const PRE_MOVE_OUT_ITEMS = [
  { label: "Paint", desc: "Touch-up / Complete Paint + Ceilings" },
  { label: "Clean", desc: "Deep Clean (Include Comments)" },
  { label: "Carpet", desc: "Repair / Replace / Stains" },
  { label: "Vinyl/Tile", desc: "Repair / Replace" },
  { label: "Blinds", desc: "Full / Partial" },
  { label: "Appliances", desc: "Repair / Replace (Specify details)" },
  { label: "Approach", desc: "Apartment entrance condition" },
  { label: "Entry", desc: "Door, lock, and entryway flooring" },
  { label: "Living Room", desc: "Walls, outlets, flooring, blinds" },
  { label: "Patio/Balcony", desc: "Railings, screen door, deck surface" },
  { label: "Kitchen", desc: "Cabinets, sink, range, counters" },
  { label: "Bathrooms", desc: "Vanity, caulking, toilet, tub, vent" },
  { label: "Bedrooms", desc: "Closets, doors, windows, carpets" },
  { label: "Closets", desc: "Shelving, rods, cleanliness" },
  { label: "Mechanical Room/Closet", desc: "Water heater flues, lines, leaks" },
  { label: "HVAC", desc: "Operation, filters, registers" },
  { label: "Pest Control", desc: "Signs of insect or rodent infestation" },
  { label: "OTHER", desc: "Any miscellaneous items" },
];

function buildLetterhead(title: string, meta: { building: string; unit: string; manager: string; date: string }) {
  return `
    <div class="letterhead">
      <div class="letterhead-logo">
        <img src="data:image/png;base64,${LOGO_B64}" alt="ApartmentCorp Logo" />
      </div>
      <div class="letterhead-title">
        <div class="form-title">${title}</div>
        <div class="form-subtitle">ApartmentCorp Property Management</div>
      </div>
    </div>
    <div class="meta-row">
      <div class="meta-cell"><span class="meta-label">Building:</span><span class="meta-value">${meta.building || '___________________________'}</span></div>
      <div class="meta-cell"><span class="meta-label">Unit #:</span><span class="meta-value">${meta.unit || '___________'}</span></div>
      <div class="meta-cell"><span class="meta-label">Inspector/Manager:</span><span class="meta-value">${meta.manager || '___________________________'}</span></div>
      <div class="meta-cell"><span class="meta-label">Inspection Date:</span><span class="meta-value">${meta.date || '___________________________'}</span></div>
    </div>
  `;
}

function buildHqsPage(data: any, blank: boolean) {
  const checked = blank ? {} : (data?.checkedTimestamps || {});
  
  const emergencyRows = HQS_EMERGENCY.map(item => {
    const isChecked = !blank && !!checked[item.id];
    const ts = isChecked ? `<div class="timestamp">${checked[item.id]}</div>` : '';
    return `
      <tr class="${isChecked ? 'row-checked' : ''}">
        <td class="check-cell"><div class="checkbox ${isChecked ? 'checked' : ''}"></div></td>
        <td><strong>${item.label}</strong> ${item.text}${ts}</td>
      </tr>`;
  }).join('');

  const nonEmergencyRows = HQS_NON_EMERGENCY.map((text, i) => {
    const id = `ne${i + 1}`;
    const isChecked = !blank && !!checked[id];
    const ts = isChecked ? `<div class="timestamp">${checked[id]}</div>` : '';
    return `
      <tr class="${isChecked ? 'row-checked' : ''}">
        <td class="check-cell"><div class="checkbox ${isChecked ? 'checked' : ''}"></div></td>
        <td>${text}${ts}</td>
      </tr>`;
  }).join('');

  return `
    <section class="form-section">
      <h2 class="section-title emergency-title">🚨 Emergency Items</h2>
      <table class="checklist-table"><tbody>${emergencyRows}</tbody></table>
      <h2 class="section-title">Non-Emergency Items</h2>
      <table class="checklist-table"><tbody>${nonEmergencyRows}</tbody></table>
      <div class="notes-section">
        <div class="notes-label">Notes / Additional Comments</div>
        <div class="notes-lines"><div class="notes-line"></div><div class="notes-line"></div><div class="notes-line"></div></div>
      </div>
      <div class="signature-row">
        <div class="sig-block"><div class="sig-line"></div><div class="sig-label">Inspector Signature / Date</div></div>
        <div class="sig-block"><div class="sig-line"></div><div class="sig-label">Manager Signature / Date</div></div>
      </div>
    </section>`;
}

function buildMakeReadyPage(data: any, blank: boolean) {
  const statuses = blank ? {} : (data?.makeReadyStatus || {});
  const makeReadyItemsFlat = [
    { id: "mr1", title: "Approach to Apartment/Entryway", items: MAKE_READY_ITEMS[0].items },
    { id: "mr2", title: "Foyer", items: MAKE_READY_ITEMS[1].items },
    { id: "mr3", title: "Bedroom 1", items: MAKE_READY_ITEMS[2].items },
    { id: "mr4", title: "Bedroom 2 & 3", items: MAKE_READY_ITEMS[3].items },
    { id: "mr5", title: "Laundry", items: MAKE_READY_ITEMS[4].items },
    { id: "mr6", title: "Closets", items: MAKE_READY_ITEMS[5].items },
    { id: "mr7", title: "Trash out Apartment Home", items: MAKE_READY_ITEMS[6].items },
    { id: "mr8", title: "Kitchen", items: MAKE_READY_ITEMS[7].items },
    { id: "mr9", title: "Caulking", items: MAKE_READY_ITEMS[8].items },
    { id: "mr10", title: "Bathrooms", items: MAKE_READY_ITEMS[9].items },
    { id: "mr11", title: "Living Room", items: MAKE_READY_ITEMS[10].items },
    { id: "mr12", title: "Mechanical Room/Closet", items: MAKE_READY_ITEMS[11].items },
    { id: "mr13", title: "HVAC", items: MAKE_READY_ITEMS[12].items },
    { id: "mr14", title: "Safety/Lock/Key", items: MAKE_READY_ITEMS[13].items },
    { id: "mr15", title: "Moisture & AMG", items: MAKE_READY_ITEMS[14].items },
    { id: "mr16", title: "Before Leaving Apartment", items: MAKE_READY_ITEMS[15].items },
  ];

  const rows = makeReadyItemsFlat.map(cat => {
    const status = statuses[cat.id] || "";
    const okChecked = status === "OK";
    const rrChecked = status === "RR";
    const cleanChecked = status === "CLEAN";
    return `
      <tr>
        <td class="cat-title">${cat.title}<div class="cat-items">${cat.items.join(' · ')}</div></td>
        <td class="status-cell"><div class="status-btn ${okChecked ? 'ok-active' : ''}">OK</div></td>
        <td class="status-cell"><div class="status-btn ${rrChecked ? 'rr-active' : ''}">RR</div></td>
        <td class="status-cell"><div class="status-btn ${cleanChecked ? 'clean-active' : ''}">CLEAN</div></td>
      </tr>`;
  }).join('');

  return `
    <section class="form-section">
      <table class="make-ready-table">
        <thead><tr>
          <th>Area / Items</th>
          <th class="status-head">OK</th>
          <th class="status-head">RR</th>
          <th class="status-head">CLEAN</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="notes-section">
        <div class="notes-label">Notes / Additional Comments</div>
        <div class="notes-lines"><div class="notes-line"></div><div class="notes-line"></div><div class="notes-line"></div></div>
      </div>
    </section>`;
}

function buildPreMoveOutPage(data: any, blank: boolean) {
  const statuses = blank ? {} : (data?.preMoveOutStatus || {});

  const rows = PRE_MOVE_OUT_ITEMS.map((item, i) => {
    const id = `pmo${i + 1}`;
    const s = statuses[id] || { needed: "", date: "", vendor: "", comments: "" };
    return `
      <tr>
        <td class="pmo-label"><strong>${item.label}</strong><div class="pmo-desc">${item.desc}</div></td>
        <td class="pmo-cell">${blank ? '' : (s.needed || '')}</td>
        <td class="pmo-cell">${blank ? '' : (s.date || '')}</td>
        <td class="pmo-cell">${blank ? '' : (s.vendor || '')}</td>
        <td class="pmo-cell">${blank ? '' : (s.comments || '')}</td>
      </tr>`;
  }).join('');

  return `
    <section class="form-section">
      <table class="pmo-table">
        <thead><tr>
          <th>Item</th>
          <th>Work Needed?</th>
          <th>Date</th>
          <th>Vendor</th>
          <th>Comments/Notes</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="notes-section">
        <div class="notes-label">Notes / Additional Comments</div>
        <div class="notes-lines"><div class="notes-line"></div><div class="notes-line"></div><div class="notes-line"></div></div>
      </div>
      <div class="signature-row">
        <div class="sig-block"><div class="sig-line"></div><div class="sig-label">Inspector Signature / Date</div></div>
        <div class="sig-block"><div class="sig-line"></div><div class="sig-label">Manager Signature / Date</div></div>
      </div>
    </section>`;
}

function buildChargeListPage(data: any, blank: boolean) {
  const prices = blank ? {} : (data?.chargeListPrices || {});
  const checked = blank ? {} : (data?.chargeListChecked || {});

  let totalChecked = 0;
  const categorySections = DEFAULT_CHARGE_CATEGORIES.map(cat => {
    const rows = cat.items.map(item => {
      const price = prices[item.id] !== undefined ? prices[item.id] : item.price;
      const isChecked = !blank && !!checked[item.id];
      if (isChecked) {
        const num = parseFloat(price.replace(/[^0-9.-]/g, ""));
        if (!isNaN(num)) totalChecked += num;
      }
      return `
        <tr class="${isChecked ? 'row-checked' : ''}">
          <td class="check-cell"><div class="checkbox ${isChecked ? 'checked' : ''}"></div></td>
          <td>${item.name}</td>
          <td class="price-cell">${blank ? item.price : price}</td>
        </tr>`;
    }).join('');
    return `
      <tr class="cat-header-row"><td colspan="3" class="cat-header">${cat.category}</td></tr>
      ${rows}`;
  }).join('');

  const totalRow = !blank ? `
    <tr class="total-row">
      <td colspan="2" class="total-label">TOTAL (Checked Items)</td>
      <td class="price-cell total-amount">$${totalChecked.toFixed(2)}</td>
    </tr>` : '';

  return `
    <section class="form-section">
      <table class="charge-table">
        <thead><tr>
          <th class="check-head"></th>
          <th>Item Description</th>
          <th class="price-head">Price</th>
        </tr></thead>
        <tbody>${categorySections}${totalRow}</tbody>
      </table>
      <div class="notes-section">
        <div class="notes-label">Notes / Additional Comments</div>
        <div class="notes-lines"><div class="notes-line"></div><div class="notes-line"></div><div class="notes-line"></div></div>
      </div>
      <div class="signature-row">
        <div class="sig-block"><div class="sig-line"></div><div class="sig-label">Resident Signature / Date</div></div>
        <div class="sig-block"><div class="sig-line"></div><div class="sig-label">Manager Signature / Date</div></div>
      </div>
    </section>`;
}

function buildFullHtml(blank: boolean, formData: any, tab?: string) {
  const meta = blank
    ? { building: '', unit: '', manager: '', date: '' }
    : {
        building: formData?.building || '',
        unit: formData?.unit || '',
        manager: formData?.managerName || '',
        date: formData?.inspectionDate || '',
      };

  let pages: string[];
  if (tab === 'hqs') {
    pages = [buildLetterhead("HQS Inspection Checklist", meta) + buildHqsPage(formData, blank)];
  } else if (tab === 'make_ready') {
    pages = [buildLetterhead("Make Ready Checklist", meta) + buildMakeReadyPage(formData, blank)];
  } else if (tab === 'pre_move_out') {
    pages = [buildLetterhead("Pre-Move-Out Inspection", meta) + buildPreMoveOutPage(formData, blank)];
  } else if (tab === 'charge_list') {
    pages = [buildLetterhead("Resident Charge List", meta) + buildChargeListPage(formData, blank)];
  } else {
    pages = [
      buildLetterhead("HQS Inspection Checklist", meta) + buildHqsPage(formData, blank),
      buildLetterhead("Make Ready Checklist", meta) + buildMakeReadyPage(formData, blank),
      buildLetterhead("Pre-Move-Out Inspection", meta) + buildPreMoveOutPage(formData, blank),
      buildLetterhead("Resident Charge List", meta) + buildChargeListPage(formData, blank),
    ];
  }

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 9pt; color: #1a1a2e; background: white; }
  
  .page { padding: 18px 22px 14px; page-break-after: always; }
  .page:last-child { page-break-after: avoid; }

  /* Letterhead */
  .letterhead {
    display: flex;
    align-items: center;
    gap: 14px;
    padding-bottom: 8px;
    border-bottom: 3px solid #1a3a6b;
    margin-bottom: 8px;
  }
  .letterhead-logo img { height: 44px; width: auto; }
  .letterhead-title { flex: 1; }
  .form-title { font-size: 14pt; font-weight: bold; color: #1a3a6b; line-height: 1.2; }
  .form-subtitle { font-size: 8pt; color: #4a6fa5; margin-top: 2px; }

  /* Meta row */
  .meta-row {
    display: flex;
    gap: 0;
    background: #f0f4fb;
    border: 1px solid #c8d8f0;
    border-radius: 4px;
    margin-bottom: 10px;
    overflow: hidden;
  }
  .meta-cell {
    flex: 1;
    padding: 5px 8px;
    border-right: 1px solid #c8d8f0;
    font-size: 8pt;
  }
  .meta-cell:last-child { border-right: none; }
  .meta-label { font-weight: bold; color: #1a3a6b; display: block; font-size: 7pt; text-transform: uppercase; letter-spacing: 0.3px; }
  .meta-value { color: #1a1a2e; font-size: 8.5pt; display: block; margin-top: 1px; border-bottom: 1px solid #aab8d0; min-height: 14px; }

  /* Section titles */
  .section-title { font-size: 9.5pt; font-weight: bold; color: #1a3a6b; background: #e8eef8; padding: 4px 8px; border-left: 4px solid #1a3a6b; margin: 8px 0 4px; }
  .emergency-title { color: #8b1a1a; background: #fdf0f0; border-left-color: #c0392b; }

  /* Checklist table */
  .checklist-table { width: 100%; border-collapse: collapse; }
  .checklist-table td { padding: 3px 5px; border-bottom: 1px solid #e8eef8; vertical-align: top; font-size: 8.5pt; }
  .check-cell { width: 22px; text-align: center; }
  .checkbox { width: 12px; height: 12px; border: 1.5px solid #4a6fa5; border-radius: 2px; display: inline-block; margin-top: 1px; }
  .checkbox.checked { background: #1a3a6b; border-color: #1a3a6b; position: relative; }
  .checkbox.checked::after { content: '✓'; color: white; font-size: 9px; position: absolute; top: -2px; left: 1px; }
  .row-checked td { background: #f0f7f0; }
  .timestamp { font-size: 7pt; color: #4a7a4a; margin-top: 1px; font-style: italic; }

  /* Make Ready table */
  .make-ready-table { width: 100%; border-collapse: collapse; }
  .make-ready-table th { background: #1a3a6b; color: white; padding: 4px 6px; font-size: 8pt; text-align: left; }
  .status-head { width: 48px; text-align: center; }
  .make-ready-table td { padding: 3px 6px; border-bottom: 1px solid #e0e8f4; vertical-align: top; font-size: 8pt; }
  .cat-title { font-weight: bold; color: #1a3a6b; }
  .cat-items { font-weight: normal; color: #555; font-size: 7pt; margin-top: 1px; }
  .status-cell { width: 48px; text-align: center; }
  .status-btn { display: inline-block; width: 34px; padding: 2px 0; border: 1.5px solid #aab8d0; border-radius: 3px; font-size: 7.5pt; text-align: center; color: #666; }
  .ok-active { background: #1a7a3a; color: white; border-color: #1a7a3a; }
  .rr-active { background: #c0392b; color: white; border-color: #c0392b; }
  .clean-active { background: #1a5a9b; color: white; border-color: #1a5a9b; }

  /* Pre-Move-Out table */
  .pmo-table { width: 100%; border-collapse: collapse; }
  .pmo-table th { background: #1a3a6b; color: white; padding: 4px 6px; font-size: 8pt; text-align: left; }
  .pmo-table td { padding: 4px 6px; border-bottom: 1px solid #e0e8f4; vertical-align: top; font-size: 8pt; }
  .pmo-label { width: 120px; font-weight: bold; color: #1a3a6b; }
  .pmo-desc { font-weight: normal; color: #666; font-size: 7pt; }
  .pmo-cell { min-width: 80px; }

  /* Charge List table */
  .charge-table { width: 100%; border-collapse: collapse; }
  .charge-table th { background: #1a3a6b; color: white; padding: 4px 6px; font-size: 8pt; text-align: left; }
  .check-head { width: 22px; }
  .price-head { width: 100px; text-align: right; }
  .charge-table td { padding: 2.5px 5px; border-bottom: 1px solid #eef2f8; font-size: 8pt; vertical-align: middle; }
  .cat-header-row .cat-header { background: #e8eef8; color: #1a3a6b; font-weight: bold; font-size: 8pt; padding: 3px 6px; }
  .price-cell { text-align: right; font-family: monospace; }
  .total-row td { background: #1a3a6b; color: white; font-weight: bold; padding: 4px 6px; }
  .total-label { text-align: right; }
  .total-amount { font-size: 10pt; }

  /* Notes section */
  .notes-section { margin-top: 12px; padding-top: 8px; border-top: 1px solid #c8d8f0; }
  .notes-label { font-size: 8pt; font-weight: bold; color: #1a3a6b; margin-bottom: 6px; }
  .notes-lines { display: flex; flex-direction: column; gap: 8px; }
  .notes-line { border-bottom: 1px solid #aab8d0; height: 18px; }

  /* Signature */
  .signature-row { display: flex; gap: 30px; margin-top: 16px; padding-top: 8px; border-top: 1px solid #c8d8f0; }
  .sig-block { flex: 1; }
  .sig-line { border-bottom: 1px solid #333; height: 24px; margin-bottom: 3px; }
  .sig-label { font-size: 7.5pt; color: #666; text-align: center; }

  @page { margin: 0.4in 0.4in 0.4in 0.4in; size: letter; }
</style>
</head>
<body>
  ${pages.map((p, i) => `<div class="page${i === pages.length - 1 ? ' last-page' : ''}">${p}</div>`).join('\n  ')}
</body>
</html>`;
}

export function registerPdfRoutes(app: Express) {
  app.post("/api/pdf/export", async (req: Request, res: Response) => {
    try {
      // Verify employee session
      const emp = await getEmployeeFromReq(req);
      if (!emp) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }

      const { blank, formData, tab, employeeName } = req.body as { blank: boolean; formData?: any; tab?: string; employeeName?: string };
      const html = buildFullHtml(blank, formData || {}, tab);

      const browser = await puppeteer.launch({
        executablePath: "/usr/bin/chromium",
        args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
        headless: true,
      });

      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "load" });
      const pdfBuffer = await page.pdf({
        format: "Letter",
        printBackground: true,
        margin: { top: "0.4in", right: "0.4in", bottom: "0.4in", left: "0.4in" },
      });
      await browser.close();

      const empSlug = (employeeName || emp.employeeName || "").replace(/\s+/g, "_");
      const buildingSlug = (formData?.building || "").replace(/\s+/g, "_");
      const tabLabel = tab ? `_${tab}` : "_All_Tabs";
      const filename = blank
        ? `ApartmentCorp_Blank${tabLabel}_${empSlug || "Forms"}.pdf`
        : `ApartmentCorp_Inspection${tabLabel}_${buildingSlug || "Filled"}_${empSlug}.pdf`;

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(Buffer.from(pdfBuffer));
    } catch (err) {
      console.error("[PDF Export Error]", err);
      res.status(500).json({ error: "PDF generation failed" });
    }
  });
}
