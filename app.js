import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

let auth = null;
let googleProvider = null;

try {
  if (firebaseConfig.apiKey !== "YOUR_FIREBASE_API_KEY") {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
  }
} catch (e) {
  console.warn("Firebase optional mode:", e.message);
}

// DOM Elements
const plateInput = document.getElementById("plateInput");
const livePlatePreview = document.getElementById("livePlatePreview");
const clearInputBtn = document.getElementById("clearInputBtn");
const searchForm = document.getElementById("searchForm");
const loader = document.getElementById("loader");
const errorBox = document.getElementById("errorBox");
const resultCard = document.getElementById("resultCard");
const copyResultBtn = document.getElementById("copyResultBtn");

let lastVehicleData = null;

// Format plate for live preview
function formatPlateDisplay(raw) {
  const clean = raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  if (!clean) return "UP 16 AB 1234";
  const match = clean.match(/^([A-Z]{2}|[0-9]{2}BH)(\d{1,2})([A-Z]{0,3})(\d{0,4})$/);
  if (match) {
    return [match[1], match[2], match[3], match[4]].filter(Boolean).join(" ");
  }
  return clean;
}

plateInput.addEventListener("input", () => {
  const val = plateInput.value;
  livePlatePreview.textContent = formatPlateDisplay(val);
  clearInputBtn.classList.toggle("hidden", val.length === 0);
});

clearInputBtn.addEventListener("click", () => {
  plateInput.value = "";
  livePlatePreview.textContent = "UP 16 AB 1234";
  clearInputBtn.classList.add("hidden");
  plateInput.focus();
});

// Quick State Chips
document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const plate = chip.getAttribute("data-plate");
    plateInput.value = formatPlateDisplay(plate);
    livePlatePreview.textContent = formatPlateDisplay(plate);
    clearInputBtn.classList.remove("hidden");
    fetchVehicleDetails(plate);
  });
});

// Tab Switcher
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));

    btn.classList.add("active");
    const targetId = btn.getAttribute("data-tab");
    document.getElementById(targetId).classList.remove("hidden");
  });
});

// Direct Search (No Login Needed)
searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  fetchVehicleDetails(plateInput.value);
});

async function fetchVehicleDetails(rawInput) {
  const cleanPlate = rawInput.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

  if (cleanPlate.length < 6) {
    showError("Please enter a valid Indian vehicle number (e.g., UP 16 AB 1234).");
    return;
  }

  errorBox.classList.add("hidden");
  resultCard.classList.add("hidden");
  loader.classList.remove("hidden");

  try {
    const response = await fetch(`/api/vehicle?plate=${encodeURIComponent(cleanPlate)}`);
    const data = await response.json();

    loader.classList.add("hidden");

    if (!response.ok || !data.success) {
      showError(data.message || "Invalid vehicle registration format.");
      return;
    }

    lastVehicleData = data.vehicle;
    renderResult(data.vehicle);
  } catch (err) {
    loader.classList.add("hidden");
    showError("Unable to reach server. Please try again.");
  }
}

function renderResult(v) {
  // Header & KPI Strip
  document.getElementById("resPlate").textContent = v.formattedPlate;
  document.getElementById("resSubModel").textContent = `${v.model} • ${v.fuel}`;
  document.getElementById("resStateTag").textContent = v.state;
  document.getElementById("resStatus").textContent = v.status;

  const pendingChallans = v.challans.filter((c) => c.status === "Pending");
  const totalDue = pendingChallans.reduce((sum, c) => sum + c.amount, 0);

  const kpiChallanEl = document.getElementById("kpiChallanCount");
  if (pendingChallans.length > 0) {
    kpiChallanEl.textContent = `${pendingChallans.length} (₹${totalDue.toLocaleString("en-IN")})`;
    kpiChallanEl.className = "text-warn";
  } else {
    kpiChallanEl.textContent = "0 Pending (Clean)";
    kpiChallanEl.className = "text-ok";
  }

  document.getElementById("kpiBlacklist").textContent = v.blacklistStatus;
  document.getElementById("kpiFinance").textContent = v.financeShort;
  document.getElementById("kpiAge").textContent = v.vehicleAge;

  // Owner Card
  document.getElementById("resOwner").textContent = v.maskedOwner;
  document.getElementById("ownerInitial").textContent = v.maskedOwner.charAt(0);
  document.getElementById("resOwnershipBadge").textContent = v.ownership;

  // Tab 1: RC & Technical Specs
  document.getElementById("resModel").textContent = v.model;
  document.getElementById("resRto").textContent = v.rto;
  document.getElementById("resRegDate").textContent = v.regDate;
  document.getElementById("resFuel").textContent = v.fuel;
  document.getElementById("resChassis").textContent = v.chassis;
  document.getElementById("resEngine").textContent = v.engine;
  document.getElementById("resClass").textContent = v.vehicleClass;
  document.getElementById("resColor").textContent = v.colorBody;
  document.getElementById("resEngineSpecs").textContent = v.engineSpecs;
  document.getElementById("resInsurance").textContent = v.insurance;
  document.getElementById("resFitness").textContent = v.fitnessUpto;
  document.getElementById("resPucc").textContent = `${v.pucc} • Tax Paid`;

  // Tab 2: e-Challan List
  const tabBadge = document.getElementById("challanTabBadge");
  tabBadge.textContent = pendingChallans.length;
  tabBadge.classList.toggle("zero", pendingChallans.length === 0);

  document.getElementById("totalDueAmount").textContent = `₹${totalDue.toLocaleString("en-IN")}`;
  document.getElementById("challanSummaryText").textContent =
    `${v.challans.length} total record(s) found • ${pendingChallans.length} pending`;

  const challanListEl = document.getElementById("challanList");
  challanListEl.innerHTML = v.challans
    .map(
      (c) => `
      <div class="challan-item ${c.status === "Disposed" ? "paid" : ""}">
        <div class="challan-top">
          <span class="challan-no">#${c.challanNo}</span>
          <span class="challan-badge ${c.status === "Pending" ? "pending" : "paid"}">
            ${c.status === "Pending" ? "PENDING PAYMENT" : "DISPOSED / PAID"}
          </span>
        </div>
        <div class="challan-offense">${c.offense}</div>
        <div class="challan-meta">
          <span>${c.date} &bull; ${c.location}</span>
          <span class="challan-fine">Fine: ₹${c.amount.toLocaleString("en-IN")}</span>
        </div>
      </div>
    `
    )
    .join("");

  // Tab 3: Ownership & Timeline History
  document.getElementById("resFinancer").textContent = v.financerFull;
  document.getElementById("resNoc").textContent = v.nocStatus;
  document.getElementById("resOdometer").textContent = v.odometerLog;

  const timelineEl = document.getElementById("historyTimeline");
  timelineEl.innerHTML = v.timeline
    .map(
      (item) => `
      <div class="timeline-event">
        <div class="timeline-date">${item.date}</div>
        <div class="timeline-title">${item.title}</div>
        <div class="timeline-desc">${item.desc}</div>
      </div>
    `
    )
    .join("");

  resultCard.classList.remove("hidden");
  resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
}

// Copy Complete Report
copyResultBtn.addEventListener("click", () => {
  if (!lastVehicleData) return;
  const v = lastVehicleData;
  const pending = v.challans.filter((c) => c.status === "Pending");
  const due = pending.reduce((s, c) => s + c.amount, 0);

  const report = `Ankit Car Info — Complete Vehicle Report
Plate: ${v.formattedPlate} (${v.state})
Owner: ${v.maskedOwner} (${v.ownership})
Model: ${v.model}
RTO: ${v.rto}
Reg Date: ${v.regDate} | Age: ${v.vehicleAge}
Insurance Upto: ${v.insurance}
Loan Status: ${v.financerFull}
Blacklist: ${v.blacklistStatus}
Pending Challans: ${pending.length} (Due: ₹${due})`;

  navigator.clipboard.writeText(report);
  copyResultBtn.textContent = "Copied!";
  setTimeout(() => (copyResultBtn.textContent = "Copy Report"), 2000);
});

// ================= OPTIONAL AUTH LOGIC =================
const loggedOutNav = document.getElementById("loggedOutNav");
const loggedInNav = document.getElementById("loggedInNav");
const userEmailDisplay = document.getElementById("userEmailDisplay");
const openAuthBtn = document.getElementById("openAuthBtn");
const logoutBtn = document.getElementById("logoutBtn");
const authModal = document.getElementById("authModal");
const closeAuthBtn = document.getElementById("closeAuthBtn");
const authTitle = document.getElementById("authTitle");
const authForm = document.getElementById("authForm");
const nameGroup = document.getElementById("nameGroup");
const authName = document.getElementById("authName");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const googleLoginBtn = document.getElementById("googleLoginBtn");
const toggleAuthMode = document.getElementById("toggleAuthMode");
const switchText = document.getElementById("switchText");
const authError = document.getElementById("authError");

let isSignUpMode = false;

if (auth) {
  onAuthStateChanged(auth, (user) => {
    if (user) {
      loggedOutNav.classList.add("hidden");
      loggedInNav.classList.remove("hidden");
      userEmailDisplay.textContent = user.displayName || user.email;
      authModal.classList.add("hidden");
    } else {
      loggedOutNav.classList.remove("hidden");
      loggedInNav.classList.add("hidden");
    }
  });
}

openAuthBtn.addEventListener("click", () => {
  authError.classList.add("hidden");
  authModal.classList.remove("hidden");
});

closeAuthBtn.addEventListener("click", () => authModal.classList.add("hidden"));

toggleAuthMode.addEventListener("click", (e) => {
  e.preventDefault();
  isSignUpMode = !isSignUpMode;
  authError.classList.add("hidden");
  authTitle.textContent = isSignUpMode ? "Create Account" : "Welcome Back";
  authSubmitBtn.textContent = isSignUpMode ? "Sign Up" : "Login";
  nameGroup.classList.toggle("hidden", !isSignUpMode);
  switchText.textContent = isSignUpMode ? "Already have an account?" : "New to Ankit Car Info?";
  toggleAuthMode.textContent = isSignUpMode ? "Login" : "Create Account";
});

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!auth) {
    authError.textContent = "Add Firebase keys in app.js to enable accounts.";
    authError.classList.remove("hidden");
    return;
  }
  try {
    if (isSignUpMode) {
      const cred = await createUserWithEmailAndPassword(auth, authEmail.value.trim(), authPassword.value);
      if (authName.value.trim()) {
        await updateProfile(cred.user, { displayName: authName.value.trim() });
      }
    } else {
      await signInWithEmailAndPassword(auth, authEmail.value.trim(), authPassword.value);
    }
    authForm.reset();
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove("hidden");
  }
});

googleLoginBtn.addEventListener("click", async () => {
  if (!auth) {
    authError.textContent = "Add Firebase keys in app.js to enable Google Sign-In.";
    authError.classList.remove("hidden");
    return;
  }
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove("hidden");
  }
});

logoutBtn.addEventListener("click", async () => {
  if (auth) await signOut(auth);
});