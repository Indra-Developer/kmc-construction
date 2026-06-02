import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCx9ulZ8kn3FCbY4ZQFp8uOl1xjWDYymPg",
  authDomain: "kmc-construction1.firebaseapp.com",
  projectId: "kmc-construction1",
  storageBucket: "kmc-construction1.firebasestorage.app",
  messagingSenderId: "826297187082",
  appId: "1:826297187082:web:120b0615c332a74d8dd8f3",
  measurementId: "G-GZT8C098NM"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const state = {
  projects: [],
  videos: [],
  gallery: [],
  originalValues: {
    projectForm: null,
    videoForm: null,
    galleryForm: null
  },
  unsubscribers: [],
  started: false
};

const configs = {
  projectForm: {
    collectionName: "topProjects",
    listId: "projectList",
    searchId: "projectSearch",
    stateKey: "projects",
    titleId: "projectFormTitle",
    editTitle: "Update Project Card",
    createTitle: "Project Card",
    searchable: ["title", "shortDescription", "category", "projectType", "status", "location", "price"],
    numberFields: ["areaSqFt", "sortOrder"],
    booleanFields: ["isTopProject", "isTrending", "isFinestWork", "showOnHome", "isPublished"],
    arrayFields: ["tags"],
    imageField: "coverImageUrl",
    previewId: "projectImagePreview",
    defaultValues: {
      isTopProject: true,
      isTrending: true,
      isFinestWork: false,
      showOnHome: true,
      isPublished: true,
      sortOrder: 1
    }
  },

  videoForm: {
    collectionName: "youtubeVideos",
    listId: "videoList",
    searchId: "videoSearch",
    stateKey: "videos",
    titleId: "videoFormTitle",
    editTitle: "Update YouTube Card",
    createTitle: "YouTube Card",
    searchable: ["title", "shortDescription", "category", "relatedProjectName", "youtubeUrl"],
    numberFields: ["sortOrder"],
    booleanFields: ["isLatest", "isTrending", "showOnHome", "isPublished"],
    arrayFields: ["tags"],
    imageField: "thumbnailUrl",
    previewId: "videoThumbPreview",
    defaultValues: {
      isLatest: true,
      isTrending: true,
      showOnHome: true,
      isPublished: true,
      sortOrder: 1
    }
  },

  galleryForm: {
    collectionName: "galleryImages",
    listId: "galleryList",
    searchId: "gallerySearch",
    stateKey: "gallery",
    titleId: "galleryFormTitle",
    editTitle: "Update Gallery Card",
    createTitle: "Gallery Card",
    searchable: ["imageTitle", "projectName", "category", "imageType", "projectStatus", "location"],
    numberFields: ["sortOrder"],
    booleanFields: ["isFeatured", "showOnHome", "isFinestWork", "isPublished"],
    arrayFields: ["tags"],
    imageField: "imageUrl",
    previewId: "galleryImagePreview",
    defaultValues: {
      isFeatured: true,
      showOnHome: true,
      isFinestWork: false,
      isPublished: true,
      sortOrder: 1
    }
  }
};

/* ---------------- Auth ---------------- */

const loginScreen = document.getElementById("loginScreen");
const adminShell = document.getElementById("adminShell");
const loginForm = document.getElementById("loginForm");
const loginBtn = document.getElementById("loginBtn");
const loginError = document.getElementById("loginError");
const logoutBtn = document.getElementById("logoutBtn");
const adminEmailText = document.getElementById("adminEmailText");

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  loginError.classList.add("hidden");
  loginBtn.disabled = true;
  loginBtn.textContent = "Logging in...";

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    loginError.textContent = friendlyAuthError(error);
    loginError.classList.remove("hidden");
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Login to Dashboard";
  }
});

logoutBtn?.addEventListener("click", async () => {
  try {
    await signOut(auth);
    showToast("Logged out", "You have logged out successfully.");
  } catch (error) {
    showToast("Logout failed", error.message, "error");
  }
});

onAuthStateChanged(auth, (user) => {
  if (user) {
    loginScreen.classList.add("hidden");
    adminShell.classList.remove("hidden");
    adminEmailText.textContent = user.email || "Admin";
    startAdmin();
  } else {
    stopListeners();
    adminShell.classList.add("hidden");
    loginScreen.classList.remove("hidden");
  }
});

function friendlyAuthError(error) {
  const code = error?.code || "";
  if (code.includes("invalid-credential")) return "Invalid email or password. Please check and try again.";
  if (code.includes("user-not-found")) return "No admin account found with this email.";
  if (code.includes("wrong-password")) return "Wrong password. Please try again.";
  if (code.includes("too-many-requests")) return "Too many attempts. Please wait and try again.";
  return error.message || "Login failed. Please try again.";
}

/* ---------------- UI ---------------- */

const tabButtons = document.querySelectorAll("[data-tab-btn]");
const tabSections = document.querySelectorAll(".tab-section");
const sidebar = document.getElementById("sidebar");
const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function openTab(tabName) {
  tabButtons.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tabBtn === tabName);
  });

  tabSections.forEach(section => {
    section.classList.toggle("hidden", section.id !== `tab-${tabName}`);
  });

  closeSidebar();
}

function openSidebar() {
  sidebar.classList.remove("-translate-x-full");
  sidebarOverlay.classList.remove("hidden");
}

function closeSidebar() {
  sidebar.classList.add("-translate-x-full");
  sidebarOverlay.classList.add("hidden");
}

mobileMenuBtn?.addEventListener("click", openSidebar);
sidebarOverlay?.addEventListener("click", closeSidebar);

tabButtons.forEach(btn => {
  btn.addEventListener("click", () => openTab(btn.dataset.tabBtn));
});

openTab("dashboard");

function showToast(title, msg, type = "success") {
  const toast = document.getElementById("toast");
  const toastTitle = document.getElementById("toastTitle");
  const toastMsg = document.getElementById("toastMsg");
  const toastIcon = document.getElementById("toastIcon");

  toastTitle.textContent = title;
  toastMsg.textContent = msg;
  toastIcon.textContent = type === "error" ? "!" : "✓";
  toastIcon.className = type === "error"
    ? "grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600 font-black"
    : "grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brandLight text-brand font-black";

  toast.classList.remove("hidden");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 3200);
}

function escapeHTML(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeImage(url) {
  return url && String(url).trim()
    ? url
    : "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop&q=80";
}

/* ---------------- Data helpers ---------------- */

function normalizeArray(value) {
  if (Array.isArray(value)) return value.map(v => String(v).trim()).filter(Boolean);
  return String(value || "")
    .split(",")
    .map(v => v.trim())
    .filter(Boolean);
}

function valuesEqual(a, b) {
  if (Array.isArray(a) || Array.isArray(b)) {
    return JSON.stringify(a || []) === JSON.stringify(b || []);
  }
  return a === b;
}

function readFormData(form, cfg) {
  const data = {};
  const formData = new FormData(form);

  for (const [key, value] of formData.entries()) {
    if (key === "docId") continue;

    if (cfg.arrayFields.includes(key)) {
      data[key] = normalizeArray(value);
    } else if (cfg.numberFields.includes(key)) {
      data[key] = value === "" ? 0 : Number(value);
    } else {
      data[key] = String(value).trim();
    }
  }

  cfg.booleanFields.forEach(field => {
    data[field] = Boolean(form.elements[field]?.checked);
  });

  return data;
}

function fillForm(formId, item) {
  const form = document.getElementById(formId);
  const cfg = configs[formId];

  form.reset();
  form.elements.docId.value = item.id;

  Object.entries(item).forEach(([key, value]) => {
    if (!form.elements[key]) return;

    if (cfg.booleanFields.includes(key)) {
      form.elements[key].checked = Boolean(value);
    } else if (cfg.arrayFields.includes(key)) {
      form.elements[key].value = Array.isArray(value) ? value.join(", ") : "";
    } else if (key !== "id") {
      form.elements[key].value = value ?? "";
    }
  });

  const preview = document.getElementById(cfg.previewId);
  const imageUrl = item[cfg.imageField];

  if (preview && imageUrl) {
    preview.src = imageUrl;
    preview.classList.remove("hidden");
  }

  state.originalValues[formId] = readFormData(form, cfg);
  document.getElementById(cfg.titleId).textContent = cfg.editTitle;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetForm(formId) {
  const form = document.getElementById(formId);
  const cfg = configs[formId];

  form.reset();
  form.elements.docId.value = "";

  Object.entries(cfg.defaultValues).forEach(([key, value]) => {
    if (!form.elements[key]) return;
    if (typeof value === "boolean") {
      form.elements[key].checked = value;
    } else {
      form.elements[key].value = value;
    }
  });

  const preview = document.getElementById(cfg.previewId);
  if (preview) {
    preview.src = "";
    preview.classList.add("hidden");
  }

  state.originalValues[formId] = null;
  document.getElementById(cfg.titleId).textContent = cfg.createTitle;
}

function getChangedFields(newData, oldData) {
  if (!oldData) return newData;

  const changed = {};
  Object.entries(newData).forEach(([key, value]) => {
    if (!valuesEqual(value, oldData[key])) {
      changed[key] = value;
    }
  });

  return changed;
}

/* ---------------- Render cards ---------------- */

function statusPill(isPublished) {
  return isPublished
    ? `<span class="rounded-full bg-green-50 px-3 py-1 text-[11px] font-black text-green-700">Published</span>`
    : `<span class="rounded-full bg-red-50 px-3 py-1 text-[11px] font-black text-red-700">Hidden</span>`;
}

function actionButtons(type, id) {
  return `
    <div class="mt-4 flex gap-2">
      <button data-edit="${type}" data-id="${id}"
        class="flex-1 rounded-xl bg-brand px-3 py-2 text-xs font-black text-white hover:bg-brandDark">
        Edit
      </button>
      <button data-delete="${type}" data-id="${id}"
        class="flex-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-black text-red-700 hover:bg-red-100">
        Delete
      </button>
    </div>
  `;
}

function renderProjectCard(item) {
  return `
    <article class="overflow-hidden rounded-[24px] border border-line bg-white shadow-soft sm:grid sm:grid-cols-[180px_1fr]">
      <img src="${safeImage(item.coverImageUrl)}" alt="${escapeHTML(item.title)}" class="h-52 w-full object-cover sm:h-full">
      <div class="p-4">
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full bg-orange/10 px-3 py-1 text-[11px] font-black text-orange">${escapeHTML(item.category || "Project")}</span>
          ${statusPill(item.isPublished)}
        </div>
        <h3 class="mt-3 text-lg font-black leading-tight">${escapeHTML(item.title || "Untitled project")}</h3>
        <p class="mt-1 line-clamp-2 text-sm leading-6 text-muted">${escapeHTML(item.shortDescription || "")}</p>

        <div class="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          <div class="rounded-xl bg-soft p-2"><b>${escapeHTML(item.bhk || "-")}</b><br><span class="text-muted">BHK</span></div>
          <div class="rounded-xl bg-soft p-2"><b>${escapeHTML(item.areaSqFt || "-")}</b><br><span class="text-muted">Sq.ft</span></div>
          <div class="rounded-xl bg-soft p-2"><b>${escapeHTML(item.price || "-")}</b><br><span class="text-muted">Price</span></div>
        </div>

        <p class="mt-3 text-xs font-bold text-muted">📍 ${escapeHTML(item.location || "")}</p>
        ${actionButtons("projectForm", item.id)}
      </div>
    </article>
  `;
}

function renderVideoCard(item) {
  return `
    <article class="overflow-hidden rounded-[24px] border border-line bg-white shadow-soft sm:grid sm:grid-cols-[180px_1fr]">
      <div class="relative">
        <img src="${safeImage(item.thumbnailUrl)}" alt="${escapeHTML(item.title)}" class="h-52 w-full object-cover sm:h-full">
        <div class="absolute inset-0 grid place-items-center bg-black/20">
          <span class="grid h-14 w-14 place-items-center rounded-full bg-red-600 text-white shadow-soft">▶</span>
        </div>
      </div>
      <div class="p-4">
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full bg-red-50 px-3 py-1 text-[11px] font-black text-red-600">${escapeHTML(item.category || "Video")}</span>
          ${statusPill(item.isPublished)}
        </div>
        <h3 class="mt-3 text-lg font-black leading-tight">${escapeHTML(item.title || "Untitled video")}</h3>
        <p class="mt-1 line-clamp-2 text-sm leading-6 text-muted">${escapeHTML(item.shortDescription || "")}</p>
        <p class="mt-3 text-xs font-bold text-muted">🎬 ${escapeHTML(item.relatedProjectName || "KMC Construction")}</p>
        <a href="${escapeHTML(item.youtubeUrl || "#")}" target="_blank" class="mt-3 inline-block text-xs font-black text-red-600">Open YouTube ↗</a>
        ${actionButtons("videoForm", item.id)}
      </div>
    </article>
  `;
}

function renderGalleryCard(item) {
  return `
    <article class="overflow-hidden rounded-[24px] border border-line bg-white shadow-soft sm:grid sm:grid-cols-[180px_1fr]">
      <img src="${safeImage(item.imageUrl)}" alt="${escapeHTML(item.imageTitle)}" class="h-52 w-full object-cover sm:h-full">
      <div class="p-4">
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full bg-orange/10 px-3 py-1 text-[11px] font-black text-orange">${escapeHTML(item.imageType || "Image")}</span>
          ${statusPill(item.isPublished)}
        </div>
        <h3 class="mt-3 text-lg font-black leading-tight">${escapeHTML(item.imageTitle || "Untitled image")}</h3>
        <p class="mt-1 text-sm font-black text-brand">${escapeHTML(item.projectName || "")}</p>
        <p class="mt-2 text-xs font-bold text-muted">📍 ${escapeHTML(item.location || "")}</p>
        <p class="mt-2 text-xs text-muted">${escapeHTML(item.category || "")} · ${escapeHTML(item.projectStatus || "")}</p>
        ${actionButtons("galleryForm", item.id)}
      </div>
    </article>
  `;
}

function renderList(formId) {
  const cfg = configs[formId];
  const list = document.getElementById(cfg.listId);
  const searchInput = document.getElementById(cfg.searchId);
  const search = (searchInput?.value || "").toLowerCase().trim();

  let data = state[cfg.stateKey];

  if (search) {
    data = data.filter(item => cfg.searchable.some(field => String(item[field] || "").toLowerCase().includes(search)));
  }

  if (!data.length) {
    list.innerHTML = `
      <div class="rounded-3xl border border-dashed border-line bg-soft p-8 text-center">
        <p class="text-3xl">📭</p>
        <h3 class="mt-2 font-black">No cards found</h3>
        <p class="mt-1 text-sm text-muted">Create your first card from the form.</p>
      </div>
    `;
    return;
  }

  const renderer = formId === "projectForm"
    ? renderProjectCard
    : formId === "videoForm"
      ? renderVideoCard
      : renderGalleryCard;

  list.innerHTML = data.map(renderer).join("");
}

/* ---------------- Firebase listeners ---------------- */

function watchCollection(formId) {
  const cfg = configs[formId];
  const q = query(collection(db, cfg.collectionName), orderBy("sortOrder", "asc"));

  const unsubscribe = onSnapshot(q, snapshot => {
    state[cfg.stateKey] = snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data()
    }));

    renderList(formId);
    updateDashboard();
  }, error => {
    showToast("Firebase Error", error.message, "error");
  });

  state.unsubscribers.push(unsubscribe);
}

function stopListeners() {
  state.unsubscribers.forEach(unsubscribe => unsubscribe());
  state.unsubscribers = [];
  state.started = false;
  state.projects = [];
  state.videos = [];
  state.gallery = [];
  updateDashboard();
}

function updateDashboard() {
  document.getElementById("countProjects").textContent = state.projects.length;
  document.getElementById("countVideos").textContent = state.videos.length;
  document.getElementById("countGallery").textContent = state.gallery.length;
}

function startAdmin() {
  if (state.started) return;
  state.started = true;

  Object.keys(configs).forEach(formId => {
    resetForm(formId);
    watchCollection(formId);
  });
}

/* ---------------- Events ---------------- */

Object.keys(configs).forEach(formId => {
  const form = document.getElementById(formId);
  const cfg = configs[formId];

  form.addEventListener("submit", async event => {
    event.preventDefault();

    try {
      const docId = form.elements.docId.value;
      const data = readFormData(form, cfg);

      if (docId) {
        const changed = getChangedFields(data, state.originalValues[formId]);

        if (!Object.keys(changed).length) {
          showToast("No changes", "You did not change any field.");
          return;
        }

        changed.updatedAt = serverTimestamp();
        await updateDoc(doc(db, cfg.collectionName, docId), changed);
        showToast("Updated", "Only changed fields were updated successfully.");
      } else {
        data.createdAt = serverTimestamp();
        data.updatedAt = serverTimestamp();
        await addDoc(collection(db, cfg.collectionName), data);
        showToast("Created", "New card created successfully.");
      }

      resetForm(formId);
    } catch (error) {
      showToast("Save failed", error.message, "error");
    }
  });

  document.getElementById(cfg.searchId).addEventListener("input", () => renderList(formId));
});

document.body.addEventListener("click", async event => {
  const editBtn = event.target.closest("[data-edit]");
  const deleteBtn = event.target.closest("[data-delete]");
  const resetBtn = event.target.closest("[data-reset-form]");

  if (resetBtn) {
    resetForm(resetBtn.dataset.resetForm);
    return;
  }

  if (editBtn) {
    const formId = editBtn.dataset.edit;
    const cfg = configs[formId];
    const item = state[cfg.stateKey].find(row => row.id === editBtn.dataset.id);
    if (item) fillForm(formId, item);
    return;
  }

  if (deleteBtn) {
    const formId = deleteBtn.dataset.delete;
    const cfg = configs[formId];
    const id = deleteBtn.dataset.id;

    const ok = confirm("Are you sure you want to delete this card?");
    if (!ok) return;

    try {
      await deleteDoc(doc(db, cfg.collectionName, id));
      showToast("Deleted", "Card deleted successfully.");
      resetForm(formId);
    } catch (error) {
      showToast("Delete failed", error.message, "error");
    }
  }
});

document.querySelectorAll(".image-url-input").forEach(input => {
  input.addEventListener("input", () => {
    const preview = document.getElementById(input.dataset.previewTarget);
    const url = input.value.trim();

    if (url) {
      preview.src = url;
      preview.classList.remove("hidden");
    } else {
      preview.src = "";
      preview.classList.add("hidden");
    }
  });
});

/* ---------------- YouTube auto fields ---------------- */

function extractYouTubeId(url) {
  if (!url) return "";

  const patterns = [
    /youtu\.be\/([^?&]+)/,
    /youtube\.com\/watch\?v=([^?&]+)/,
    /youtube\.com\/shorts\/([^?&]+)/,
    /youtube\.com\/embed\/([^?&]+)/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) return match[1];
  }

  return "";
}

const youtubeUrlInput = document.getElementById("youtubeUrlInput");
const youtubeVideoIdInput = document.getElementById("youtubeVideoIdInput");
const thumbnailUrlInput = document.getElementById("thumbnailUrlInput");
const videoThumbPreview = document.getElementById("videoThumbPreview");

youtubeUrlInput?.addEventListener("input", () => {
  const videoId = extractYouTubeId(youtubeUrlInput.value.trim());
  youtubeVideoIdInput.value = videoId;

  if (videoId) {
    const thumb = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    thumbnailUrlInput.value = thumb;
    videoThumbPreview.src = thumb;
    videoThumbPreview.classList.remove("hidden");
  } else {
    thumbnailUrlInput.value = "";
    videoThumbPreview.src = "";
    videoThumbPreview.classList.add("hidden");
  }
});
