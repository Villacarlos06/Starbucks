import { auth, db, collection, addDoc, getDocs, doc, updateDoc, deleteDoc } from "./js/app.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

let allProducts = []; // store for search filter

// --- Auth Guard ---
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }
  await loadInventory();
});

// --- Logout ---
document.getElementById("logoutBtn").addEventListener("click", async () => {
  const { signOut } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
  await signOut(auth);
  window.location.href = "index.html";
});

// --- Form Submit (Add / Edit) ---
document.getElementById("productForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const productData = {
    name: document.getElementById("productName").value.trim(),
    category: document.getElementById("category").value.trim() || "General",
    quantity: Number(document.getElementById("quantity").value),
    price: Number(document.getElementById("price").value),
    updatedAt: new Date(),
  };

  const editId = document.getElementById("editId").value;

  if (editId) {
    // Update existing
    await updateDoc(doc(db, "products", editId), productData);
    document.getElementById("editId").value = "";
    document.getElementById("formTitle").textContent = "Add New Product";
  } else {
    // Add new
    productData.createdAt = new Date();
    await addDoc(collection(db, "products"), productData);
  }

  document.getElementById("productForm").reset();
  await loadInventory();
});

// --- Load & Render Inventory ---
async function loadInventory() {
  const snap = await getDocs(collection(db, "products"));
  allProducts = [];

  snap.forEach((doc) => {
    allProducts.push({ id: doc.id, ...doc.data() });
  });

  renderInventory(allProducts);
}

// --- Render Table ---
function renderInventory(products) {
  const table = document.getElementById("inventoryTable");
  table.innerHTML = "";

  if (products.length === 0) {
    table.innerHTML = `<tr><td colspan="6">No products found.</td></tr>`;
    return;
  }

  products.forEach((p) => {
    const status = p.quantity <= 10
      ? `<span style="color:#D32F2F">⚠️ Low Stock</span>`
      : `<span style="color:#00704A">✅ In Stock</span>`;

    table.innerHTML += `
      <tr>
        <td>${p.name}</td>
        <td>${p.category}</td>
        <td>${p.quantity}</td>
        <td>₱${Number(p.price).toFixed(2)}</td>
        <td>${status}</td>
        <td>
          <button onclick="editProduct('${p.id}')" class="btn-sm">Edit</button>
          <button onclick="deleteProduct('${p.id}')" class="btn-sm btn-danger">Delete</button>
        </td>
      </tr>`;
  });
}

// --- Search / Filter ---
window.filterProducts = function () {
  const keyword = document.getElementById("searchInput").value.toLowerCase().trim();
  const filtered = allProducts.filter((p) =>
    p.name.toLowerCase().includes(keyword) ||
    p.category.toLowerCase().includes(keyword)
  );
  renderInventory(filtered);
};

// --- Edit Product ---
window.editProduct = async function (id) {
  const product = allProducts.find((p) => p.id === id);
  if (!product) return;

  document.getElementById("productName").value = product.name;
  document.getElementById("category").value = product.category;
  document.getElementById("quantity").value = product.quantity;
  document.getElementById("price").value = product.price;
  document.getElementById("editId").value = id;
  document.getElementById("formTitle").textContent = "Edit Product";
};

// --- Delete Product ---
window.deleteProduct = async function (id) {
  if (!confirm("Delete this product from inventory?")) return;
  await deleteDoc(doc(db, "products", id));
  await loadInventory();
};