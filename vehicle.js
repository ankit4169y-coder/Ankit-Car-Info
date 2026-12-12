const INDIAN_STATES = {
  AN: "Andaman & Nicobar Islands",
  AP: "Andhra Pradesh",
  AR: "Arunachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  CG: "Chhattisgarh",
  CH: "Chandigarh",
  DD: "Dadra & Nagar Haveli and Daman & Diu",
  DL: "Delhi (NCT)",
  GA: "Goa",
  GJ: "Gujarat",
  HP: "Himachal Pradesh",
  HR: "Haryana",
  JH: "Jharkhand",
  JK: "Jammu & Kashmir",
  KA: "Karnataka",
  KL: "Kerala",
  LA: "Ladakh",
  LD: "Lakshadweep",
  MH: "Maharashtra",
  ML: "Meghalaya",
  MN: "Manipur",
  MP: "Madhya Pradesh",
  MZ: "Mizoram",
  NL: "Nagaland",
  OD: "Odisha",
  OR: "Odisha",
  PB: "Punjab",
  PY: "Puducherry",
  RJ: "Rajasthan",
  SK: "Sikkim",
  TN: "Tamil Nadu",
  TR: "Tripura",
  TS: "Telangana",
  TG: "Telangana",
  UK: "Uttarakhand",
  UA: "Uttarakhand",
  UP: "Uttar Pradesh",
  WB: "West Bengal"
};

const KNOWN_RTOS = {
  UP16: "Noida (Gautam Buddha Nagar)",
  UP32: "Lucknow Central",
  UP53: "Gorakhpur",
  UP65: "Varanasi",
  TS07: "Ranga Reddy (Attapur)",
  TS08: "Medchal-Malkajgiri",
  TS09: "Khairatabad, Hyderabad",
  TS03: "Warangal Urban",
  MH01: "Mumbai Central (Tardeo)",
  MH02: "Mumbai West (Andheri)",
  MH12: "Pune",
  DL01: "Mall Road, North Delhi",
  DL03: "Sheikh Sarai, South Delhi",
  KA01: "Koramangala, Bengaluru",
  KA05: "Jayanagar, Bengaluru",
  BR01: "Patna",
  RJ14: "Jaipur South",
  WB02: "Kolkata",
  TN01: "Chennai Central",
  GJ01: "Ahmedabad",
  SK01: "Gangtok, East Sikkim"
};

function maskOwnerName(fullName) {
  if (!fullName || typeof fullName !== "string") return "A***t Y***v";
  return fullName
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 2) return word[0] + "*";
      return `${word[0]}${"*".repeat(word.length - 2)}${word[word.length - 1]}`;
    })
    .join(" ");
}

function hashPlate(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

const SAMPLE_OWNERS = [
  "Ankit Yadav",
  "Rohan Sharma",
  "Priya Verma",
  "Vikram Singh",
  "Neha Gupta",
  "Karthik Reddy",
  "Suresh Kumar",
  "Ananya Mishra",
  "Aditya Patel",
  "Deepak Tiwari"
];

const SAMPLE_MODELS = [
  { name: "Maruti Suzuki Swift VXI", fuel: "Petrol (BS-VI)", vClass: "Motor Car (LMV)", colorBody: "Pearl Arctic White • Hatchback", specs: "1197 cc • 5 Seater" },
  { name: "Hyundai Creta SX (O)", fuel: "Diesel (BS-VI)", vClass: "Motor Car (LMV)", colorBody: "Phantom Black • SUV", specs: "1493 cc • 5 Seater" },
  { name: "Tata Nexon XZ+ Dark", fuel: "Petrol (BS-VI)", vClass: "Motor Car (LMV)", colorBody: "Atlas Black • Compact SUV", specs: "1199 cc • 5 Seater" },
  { name: "Mahindra Scorpio-N Z8", fuel: "Diesel (BS-VI)", vClass: "Motor Car (LMV)", colorBody: "Napoli Black • SUV", specs: "2184 cc • 7 Seater" },
  { name: "Royal Enfield Classic 350", fuel: "Petrol (BS-VI)", vClass: "M-Cycle/Scooter (2WN)", colorBody: "Stealth Black • Cruiser", specs: "349 cc • 2 Seater" },
  { name: "Honda City ZX CVT", fuel: "Petrol (BS-VI)", vClass: "Motor Car (LMV)", colorBody: "Meteoroid Grey • Sedan", specs: "1498 cc • 5 Seater" },
  { name: "Toyota Innova Crysta GX", fuel: "Diesel (BS-VI)", vClass: "Motor Car (LMV)", colorBody: "Silver Metallic • MPV", specs: "2393 cc • 7 Seater" },
  { name: "Kia Seltos HTX", fuel: "Petrol (BS-VI)", vClass: "Motor Car (LMV)", colorBody: "Glacier White • SUV", specs: "1497 cc • 5 Seater" }
];

const CHALLAN_OFFENSES = [
  { offense: "Exceeding Speed Limit (Camera Detection)", amount: 1000 },
  { offense: "Disobeying Traffic Signal / Red Light Jump", amount: 1000 },
  { offense: "Parking in No-Parking / Tow-Away Zone", amount: 500 },
  { offense: "Driving Without Valid PUCC Certificate", amount: 1500 },
  { offense: "Using Mobile Phone While Driving", amount: 1000 }
];

const FINANCERS = [
  { short: "Paid / No Loan", full: "Not Hypothecated (Cash / Loan Cleared)" },
  { short: "HDFC Bank Ltd", full: "Hypothecated to HDFC Bank Ltd (Active)" },
  { short: "SBI Auto Loan", full: "Hypothecated to State Bank of India (Active)" },
  { short: "ICICI Bank Ltd", full: "Hypothecated to ICICI Bank Ltd (NOC Issued)" }
];

export default async function handler(req, res) {
  const { plate } = req.query;

  if (!plate) {
    return res.status(400).json({ success: false, message: "Vehicle number is required." });
  }

  const clean = plate.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

  const standardMatch = clean.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/);
  const bhMatch = clean.match(/^(\d{2})BH(\d{4})([A-Z]{1,2})$/);

  if (!standardMatch && !bhMatch) {
    return res.status(400).json({
      success: false,
      message: "Invalid Indian number plate format. Example: UP 16 AB 1234 or 22 BH 1234 AA"
    });
  }

  let stateCode = "BH";
  let stateName = "Bharat Series (All India)";
  let rtoLabel = "MoRTH Central BH Registry";
  let formattedPlate = clean;

  if (standardMatch) {
    const [, st, rtoNum, series, uniqueNum] = standardMatch;
    if (!INDIAN_STATES[st]) {
      return res.status(400).json({
        success: false,
        message: `Unknown state code "${st}". Enter a valid Indian state code (e.g., UP, TS, MH, DL, KA, BR).`
      });
    }

    stateCode = st;
    const paddedRto = rtoNum.padStart(2, "0");
    const rtoKey = `${st}${paddedRto}`;
    stateName = INDIAN_STATES[st];
    rtoLabel = KNOWN_RTOS[rtoKey]
      ? `${KNOWN_RTOS[rtoKey]} (${st}-${paddedRto})`
      : `${stateName} RTO Zone (${st}-${paddedRto})`;

    formattedPlate = [st, paddedRto, series, uniqueNum].filter(Boolean).join(" ");
  } else if (bhMatch) {
    const [, yr, num, letters] = bhMatch;
    formattedPlate = `${yr} BH ${num} ${letters}`;
  }

  const h = hashPlate(clean);
  const ownerRaw = clean === "UP16AB1234" ? "Ankit Yadav" : SAMPLE_OWNERS[h % SAMPLE_OWNERS.length];
  const spec = SAMPLE_MODELS[h % SAMPLE_MODELS.length];
  const finance = FINANCERS[h % FINANCERS.length];

  const regYear = 2019 + (h % 6);
  const fitnessYear = regYear + 15;
  const ageYears = 2026 - regYear;
  const ageMonths = (h % 11) + 1;

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = String((h % 27) + 1).padStart(2, "0");
  const month = months[h % 12];
  const regDate = `${day}-${month}-${regYear}`;

  const isSecondOwner = h % 4 === 0;
  const odoKm = (12000 + (h % 58000)).toLocaleString("en-IN");

  // Build realistic e-Challan list
  const offense1 = CHALLAN_OFFENSES[h % CHALLAN_OFFENSES.length];
  const offense2 = CHALLAN_OFFENSES[(h + 2) % CHALLAN_OFFENSES.length];

  const challans = [
    {
      challanNo: `${stateCode}${202600000 + (h % 899999)}`,
      offense: offense1.offense,
      amount: offense1.amount,
      date: `18-Oct-2026`,
      location: `${rtoLabel.split("(")[0].trim()} Traffic Circle`,
      status: h % 3 === 0 ? "Disposed" : "Pending"
    },
    {
      challanNo: `${stateCode}${202500000 + ((h * 7) % 899999)}`,
      offense: offense2.offense,
      amount: offense2.amount,
      date: `09-Feb-2025`,
      location: `NH-44 Toll Plaza Sector`,
      status: "Disposed"
    }
  ];

  // Build Complete Lifecycle Timeline
  const timeline = [
    {
      date: "14-Nov-2026",
      title: "Authorized Service & Odometer Verified",
      desc: `Periodic maintenance recorded at ${odoKm} km • Engine & emission parameters normal.`
    },
    {
      date: `${day}-${month}-2026`,
      title: "Comprehensive Insurance Renewed",
      desc: `Zero-depreciation policy renewed • Valid up to ${day}-${month}-2027.`
    }
  ];

  if (isSecondOwner) {
    timeline.push({
      date: `11-Jun-${regYear + 2}`,
      title: "Ownership Transferred (2nd Owner)",
      desc: `RC ownership transferred cleanly at ${rtoLabel} with valid NOC.`
    });
  }

  timeline.push({
    date: regDate,
    title: "First Vehicle Registration (New)",
    desc: `Registered as ${spec.vClass} at ${rtoLabel} • Road tax paid for 15 years.`
  });

  return res.status(200).json({
    success: true,
    vehicle: {
      formattedPlate,
      state: stateName.toUpperCase(),
      status: "ACTIVE",
      maskedOwner: maskOwnerName(ownerRaw),
      model: spec.name,
      rto: rtoLabel,
      regDate,
      vehicleAge: `${ageYears} Yrs ${ageMonths} Mos`,
      fuel: spec.fuel,
      chassis: `MA3ERF**********${100 + (h % 899)}`,
      engine: `K12M********${10 + (h % 89)}`,
      insurance: `${day}-${month}-2027`,
      fitnessUpto: `${day}-${month}-${fitnessYear}`,
      pucc: `15-${months[(h + 4) % 12]}-2027`,
      vehicleClass: spec.vClass,
      colorBody: spec.colorBody,
      engineSpecs: spec.specs,
      ownership: isSecondOwner ? "2nd Owner" : "1st Owner",
      blacklistStatus: "Clean (No Case)",
      financeShort: finance.short,
      financerFull: finance.full,
      nocStatus: "No NOC Issued • Home State Active",
      odometerLog: `${odoKm} km (Authorized Service Center)`,
      challans,
      timeline
    }
  });
}