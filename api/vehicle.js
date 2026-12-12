const INDIAN_STATES = {
  AN: "Andaman & Nicobar Islands", AP: "Andhra Pradesh", AR: "Arunachal Pradesh",
  AS: "Assam", BR: "Bihar", CG: "Chhattisgarh", CH: "Chandigarh",
  DD: "Dadra & Nagar Haveli and Daman & Diu", DL: "Delhi (NCT)", GA: "Goa",
  GJ: "Gujarat", HP: "Himachal Pradesh", HR: "Haryana", JH: "Jharkhand",
  JK: "Jammu & Kashmir", KA: "Karnataka", KL: "Kerala", LA: "Ladakh",
  LD: "Lakshadweep", MH: "Maharashtra", ML: "Meghalaya", MN: "Manipur",
  MP: "Madhya Pradesh", MZ: "Mizoram", NL: "Nagaland", OD: "Odisha",
  OR: "Odisha", PB: "Punjab", PY: "Puducherry", RJ: "Rajasthan",
  SK: "Sikkim", TN: "Tamil Nadu", TR: "Tripura", TS: "Telangana",
  TG: "Telangana", UK: "Uttarakhand", UA: "Uttarakhand", UP: "Uttar Pradesh",
  WB: "West Bengal"
};

function maskOwnerName(fullName) {
  if (!fullName || typeof fullName !== "string") return "Verified Owner";
  if (fullName.includes("*")) return fullName;
  return fullName
    .trim()
    .split(/\s+/)
    .map((w) => (w.length <= 2 ? w[0] + "*" : `${w[0]}${"*".repeat(w.length - 2)}${w[w.length - 1]}`))
    .join(" ");
}

function maskId(val) {
  if (!val || typeof val !== "string") return "Not Disclosed";
  if (val.includes("*")) return val;
  if (val.length <= 5) return val;
  return `${val.slice(0, 4)}********${val.slice(-3)}`;
}

function deepPick(obj, targetKeys, fallback = "N/A") {
  if (!obj || typeof obj !== "object") return fallback;
  const lowerTargets = targetKeys.map((k) => k.toLowerCase());
  const queue = [obj];
  const visited = new Set();

  while (queue.length > 0) {
    const curr = queue.shift();
    if (!curr || typeof curr !== "object" || visited.has(curr)) continue;
    visited.add(curr);

    for (const key of Object.keys(curr)) {
      const val = curr[key];
      if (
        lowerTargets.includes(key.toLowerCase()) &&
        val !== undefined &&
        val !== null &&
        typeof val !== "object" &&
        String(val).trim() !== ""
      ) {
        return String(val).trim();
      }
      if (val && typeof val === "object") {
        queue.push(val);
      }
    }
  }
  return fallback;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(200).end();

  const rawPlate = (req.query.plate || "").toString();
  const clean = rawPlate.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

  if (clean.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid Indian vehicle number (e.g., UP 53 EJ 0945)."
    });
  }

  const apiKey = process.env.RAPIDAPI_KEY;
  const apiHost = process.env.RAPIDAPI_HOST || "rto-vehicle-information-india.p.rapidapi.com";

  if (!apiKey) {
    return res.status(500).json({
      success: false,
      message: "RAPIDAPI_KEY is missing in Vercel Environment Variables."
    });
  }

  try {
    const apiRes = await fetch(`https://${apiHost}/getVehicleInfo`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-rapidapi-host": apiHost,
        "x-rapidapi-key": apiKey
      },
      body: JSON.stringify({
        vehicle_no: clean,
        consent: "Y",
        consent_text: "I hereby give my consent for Eccentric Labs API to fetch my information"
      })
    });

    const rawData = await apiRes.json();

    // Check if RapidAPI returned quota limit or error
    const ownerCheck = deepPick(rawData, ["owner_name", "owner", "registered_owner", "ownerName", "full_name", "name"], "");
    if (!apiRes.ok || rawData.status === false || rawData.success === false || !ownerCheck) {
      const apiMsg = rawData.message || rawData.msg || rawData.error || JSON.stringify(rawData).slice(0, 180);
      return res.status(400).json({
        success: false,
        message: `RTO API Response: ${apiMsg}`
      });
    }

    const stateCode = clean.slice(0, 2);
    const stateName = INDIAN_STATES[stateCode] || deepPick(rawData, ["state", "state_name", "state_cd"], "INDIA");

    const maker = deepPick(rawData, ["maker_description", "maker", "manufacturer", "brand_name", "vehicle_maker", "make"], "");
    const model = deepPick(rawData, ["maker_model", "model", "model_name", "vehicle_model", "variant"], "");
    const fullModel = [maker, model].filter(Boolean).join(" ") || "Registered Vehicle";

    const rto = deepPick(rawData, ["registered_at", "rto", "rto_name", "office_name", "registering_authority", "rto_office"], `${stateName} RTO`);
    const regDate = deepPick(rawData, ["registration_date", "reg_date", "regn_date", "date_of_registration", "rc_regn_dt"], "N/A");
    const fuel = deepPick(rawData, ["fuel_type", "fuel", "fuel_descr", "fuel_norms"], "N/A");
    const chassis = maskId(deepPick(rawData, ["chassis_no", "chasi_no", "chassis_number", "chassis"], "N/A"));
    const engine = maskId(deepPick(rawData, ["engine_no", "engi_no", "engine_number", "engine"], "N/A"));
    const insurance = deepPick(rawData, ["insurance_upto", "insurance_validity", "ins_upto", "rc_insurance_upto"], "N/A");
    const fitness = deepPick(rawData, ["fit_up_to", "fitness_upto", "fitness_validity", "rc_fit_upto"], "N/A");
    const pucc = deepPick(rawData, ["pucc_upto", "puc_upto", "pollution_upto", "rc_pucc_upto"], "N/A");
    const vClass = deepPick(rawData, ["vehicle_class", "vh_class_desc", "class", "category"], "LMV");
    const color = deepPick(rawData, ["color", "vehicle_color", "body_type", "colour"], "Standard");
    const cc = deepPick(rawData, ["cubic_capacity", "cc", "engine_cc"], "");
    const seats = deepPick(rawData, ["seat_capacity", "seating_capacity", "seats"], "");
    const specs = [cc ? `${cc} cc` : "", seats ? `${seats} Seater` : ""].filter(Boolean).join(" • ") || "Standard Specs";

    const ownerNo = deepPick(rawData, ["owner_number", "owner_sr_no", "ownership", "owner_count"], "1");
    const ownershipLabel = ownerNo === "1" ? "1st Owner" : ownerNo === "2" ? "2nd Owner" : `${ownerNo} Owner`;

    const financer = deepPick(rawData, ["financer", "financier", "hypothecation", "financer_name"], "");
    const financeShort = financer && financer.toLowerCase() !== "na" && financer.toLowerCase() !== "none"
      ? financer
      : "No Active Loan";
    const financerFull = financer && financer.toLowerCase() !== "na" && financer.toLowerCase() !== "none"
      ? `Hypothecated to ${financer}`
      : "Not Hypothecated (Cash / Loan Cleared)";

    const blacklist = deepPick(rawData, ["blacklist_status", "blacklist"], "Clean (No Case)");
    const rcStatus = deepPick(rawData, ["rc_status", "status"], "ACTIVE").toUpperCase();

    return res.status(200).json({
      success: true,
      vehicle: {
        formattedPlate: clean,
        state: stateName.toUpperCase(),
        status: rcStatus,
        maskedOwner: maskOwnerName(ownerCheck),
        model: fullModel,
        rto,
        regDate,
        vehicleAge: deepPick(rawData, ["vehicle_age", "age"], "Verified RC"),
        fuel,
        chassis,
        engine,
        insurance,
        fitnessUpto: fitness,
        pucc,
        vehicleClass: vClass,
        colorBody: color,
        engineSpecs: specs,
        ownership: ownershipLabel,
        blacklistStatus: blacklist,
        financeShort,
        financerFull,
        nocStatus: deepPick(rawData, ["noc_details", "noc_status"], "No NOC Issued • Home State Active"),
        odometerLog: "Live Vahan RC Record",
        challans: [],
        timeline: [
          {
            date: regDate,
            title: "Official Vahan Registration Verified",
            desc: `Registered at ${rto} • Class: ${vClass} • Status: ${rcStatus}`
          },
          {
            date: insurance,
            title: "Insurance Validity Check",
            desc: `Policy valid up to ${insurance} • Fitness valid up to ${fitness}`
          }
        ]
      }
    });
  } catch (error) {
    return res.status(502).json({
      success: false,
      message: "Live RTO server error. Please try again."
    });
  }
}
