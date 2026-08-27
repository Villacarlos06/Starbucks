import { auth, db, collection, getDocs, query, orderBy, limit } from "./js/app.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// --- Protect page ---
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }
  await loadDashboardData();
});

// --- Logout ---
document.getElementById("logoutBtn").addEventListener("click", async () => {
  const { signOut } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
  await signOut(auth);
  window.location.href = "index.html";
});

// --- Load all stats ---
async function loadDashboardData() {
  const productsSnap = await getDocs(collection(db, "products"));

  let totalProducts = 0;
  let totalQuantity = 0;
  let lowStockCount = 0;
  let totalValue = 0;

  productsSnap.forEach((doc) => {
    const data = doc.data();
    const qty = Number(data.quantity || 0);
    const price = Number(data.price || 0);

    totalProducts++;
    totalQuantity += qty;
    totalValue += qty * price;

    if (qty <= 10) lowStockCount++;
  });

  // Update display
  document.getElementById("totalProducts").textContent = totalProducts;
  document.getElementById("totalQuantity").textContent = totalQuantity;
  document.getElementById("lowStockCount").textContent = lowStockCount;
  document.getElementById("totalValue").textContent = `₱${totalValue.toFixed(2)}`;

  // Load recent activity
  await loadRecentActivity();
}

// --- Load recent stock changes ---
async function loadRecentActivity() {
  const activityTable = document.getElementById("activityTable");
  activityTable.innerHTML = "";

  const stockInSnap = await getDocs(
    query(collection(db, "stock-in"), orderBy("date", "desc"), limit(5))
  );
  const stockOutSnap = await getDocs(
    query(collection(db, "stock-out"), orderBy("date", "desc"), limit(5))
  );

  let activities = [];

  stockInSnap.forEach((doc) => {
    const d = doc.data();
    activities.push({
      name: d.product,
      change: `+${d.quantity}`,
      date: d.date?.toDate() || new Date(),
    });
  });

  stockOutSnap.forEach((doc) => {
    const d = doc.data();
    activities.push({
      name: d.product,
      change: `-${d.quantity}`,
      date: d.date?.toDate() || new Date(),
    });
  });

  // Sort by date, show latest 8
  activities.sort((a, b) => b.date - a.date);
  activities = activities.slice(0, 8);

  if (activities.length === 0) {
    activityTable.innerHTML = `<tr><td colspan="3">No recent activity yet.</td></tr>`;
    return;
  }

  activities.forEach((a) => {
    activityTable.innerHTML += `
      <tr>
        <td>${a.name}</td>
        <td>${a.change}</td>
        <td>${a.date.toLocaleString()}</td>
      </tr>`;
  });
}