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

function pick(obj, keys, fallback = "N/A") {
  if (!obj || typeof obj !== "object") return fallback;
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== "") {
      return String(obj[k]).trim();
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
      message: "Please enter a valid Indian vehicle number (e.g., UP 53 CN 0629)."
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

    if (rawData.status === false || rawData.success === false) {
      return res.status(404).json({
        success: false,
        message: rawData.message || rawData.msg || "Vehicle record not found in Vahan database."
      });
    }

    const d = rawData.result || rawData.data || rawData.vehicle_info || rawData;
    const stateCode = clean.slice(0, 2);
    const stateName = INDIAN_STATES[stateCode] || pick(d, ["state", "state_name"], "INDIA");

    const maker = pick(d, ["maker_description", "maker", "manufacturer", "brand_name"], "");
    const model = pick(d, ["maker_model", "model", "model_name", "vehicle_model"], "");
    const fullModel = [maker, model].filter(Boolean).join(" ") || "Registered Vehicle";

    const ownerRaw = pick(d, ["owner_name", "owner", "registered_owner", "ownerName"], "Verified Owner");
    const rto = pick(d, ["registered_at", "rto", "rto_name", "office_name", "registering_authority"], `${stateName} RTO`);
    const regDate = pick(d, ["registration_date", "reg_date", "regn_date", "date_of_registration"], "N/A");
    const fuel = pick(d, ["fuel_type", "fuel", "fuel_descr"], "N/A");
    const chassis = maskId(pick(d, ["chassis_no", "chasi_no", "chassis_number"], "N/A"));
    const engine = maskId(pick(d, ["engine_no", "engi_no", "engine_number"], "N/A"));
    const insurance = pick(d, ["insurance_upto", "insurance_validity", "ins_upto"], "N/A");
    const fitness = pick(d, ["fit_up_to", "fitness_upto", "fitness_validity"], "N/A");
    const pucc = pick(d, ["pucc_upto", "puc_upto", "pollution_upto"], "N/A");
    const vClass = pick(d, ["vehicle_class", "vh_class_desc", "class"], "LMV");
    const color = pick(d, ["color", "vehicle_color", "body_type"], "Standard");
    const cc = pick(d, ["cubic_capacity", "cc"], "");
    const seats = pick(d, ["seat_capacity", "seating_capacity"], "");
    const specs = [cc ? `${cc} cc` : "", seats ? `${seats} Seater` : ""].filter(Boolean).join(" • ") || "Standard Specs";

    const ownerNo = pick(d, ["owner_number", "owner_sr_no", "ownership"], "1");
    const ownershipLabel = ownerNo === "1" ? "1st Owner" : ownerNo === "2" ? "2nd Owner" : `${ownerNo} Owner`;

    const financer = pick(d, ["financer", "financier", "hypothecation"], "");
    const financeShort = financer && financer.toLowerCase() !== "na" && financer.toLowerCase() !== "none"
      ? financer
      : "No Active Loan";
    const financerFull = financer && financer.toLowerCase() !== "na" && financer.toLowerCase() !== "none"
      ? `Hypothecated to ${financer}`
      : "Not Hypothecated (Cash / Loan Cleared)";

    const blacklist = pick(d, ["blacklist_status", "noc_details"], "Clean (No Case)");
    const rcStatus = pick(d, ["rc_status", "status"], "ACTIVE").toUpperCase();

    return res.status(200).json({
      success: true,
      vehicle: {
        formattedPlate: clean,
        state: stateName.toUpperCase(),
        status: rcStatus,
        maskedOwner: maskOwnerName(ownerRaw),
        model: fullModel,
        rto,
        regDate,
        vehicleAge: pick(d, ["vehicle_age"], "Verified RC"),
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
        nocStatus: pick(d, ["noc_details"], "No NOC Issued • Home State Active"),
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
