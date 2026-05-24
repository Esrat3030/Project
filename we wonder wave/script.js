(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
        document.documentElement.classList.add('dark-mode');
    }
})();

const THEME_KEY = "theme";

const DEFAULT_POSTS = [
    {
        title: "Sunny Beach Days",
        content: "Relaxing on the golden sands of patenga sea beach and enjoying the sea breeze. The perfect destination for beach lovers seeking tranquility and natural beauty.",
        image: "images/beach.jpg"
    },
    {
        title: "Mountain Adventures",
        content: "Exploring the beautiful Bandarban hills and foggy weather at winter. Trek through misty mountains and discover hidden waterfalls and local villages.",
        image: "images/mountain.jpeg"
    },
    {
        title: "Kaptai Lake Serenity",
        content: "The stunning Kaptai Lake surrounded by lush green hills and misty mountains. A perfect destination for nature lovers and adventure seekers. Watch the sunset reflect on the calm waters as the day comes to an end. Experience camping and boating in this pristine location.",
        image: "images/kaptai/1.jpeg"
    },
    {
        title: "Kaptai Lake at Dawn",
        content: "Experience the magical sunrise over Kaptai Lake. The early morning mist hovering over the water creates a mystical atmosphere. Perfect for photography and meditation.",
        image: "images/kaptai/2.jpeg"
    },
    {
        title: "Kaptai Lake Adventure",
        content: "Boating through the pristine waters of Kaptai Lake. Explore the hidden islands, local tribal villages, and experience the rich biodiversity. A must-visit destination for adventure enthusiasts.",
        image: "images/kaptai/3.jpeg"
    },
    {
        title: "Desert Journey",
        content: "A magical experience under a golden desert beside the sea. Explore vast sand dunes, experience desert camping, and enjoy traditional meals under the starlit sky.",
        image: "images/desert.jpeg"
    },
    {
        title: "Forest Escape",
        content: "Walking through enchanting forests which look more beautiful at evening. Discover rare flora and fauna, indigenous wildlife, and the serenity of nature at its best.",
        image: "images/forest.jpeg"
    }
];

const DEFAULT_GALLERY_ITEMS = [
    {
        title: "Kaptai Lake View",
        category: "Kaptai",
        image: "images/kaptai/1.jpeg"
    },
    {
        title: "Kaptai Lake Sunrise",
        category: "Kaptai",
        image: "images/kaptai/2.jpeg"
    },
    {
        title: "Kaptai Lake Landscape",
        category: "Kaptai",
        image: "images/kaptai/3.jpeg"
    },
    {
        title: "Kaptai Lake Reflection",
        category: "Kaptai",
        image: "images/kaptai/5.jpeg"
    },
    {
        title: "Kaptai Lake Serenity",
        category: "Kaptai",
        image: "images/kaptai/6.jpeg"
    }
];

// Inspirational quotes for motivation feature
const MOTIVATIONAL_QUOTES = [
    "Travel is the only thing you buy that makes you richer! ✈️",
    "Adventure is worthwhile in itself. - Amelia Earhart 🧭",
    "The world is a book, and those who do not travel read only one page. 📖",
    "Travel leaves you speechless, then turns you into a storyteller. 🗣️",
    "We travel not to escape life, but for life not to escape us. 🌍",
    "Wherever you go becomes a part of you. ❤️",
    "Travel is fatal to prejudice, bigotry, and narrow-mindedness. 🤝",
    "The journey not the arrival matters. - T.S. Eliot 🛤️",
    "Travel is the greatest teacher. 👨‍🎓",
    "Take only memories, leave only footprints! 👣"
];

const USER_POSTS_KEY = "esrat-travel-blog-posts";
const MESSAGES_KEY = "esrat-travel-blog-messages";
const PREFERENCES_KEY = "esrat-travel-blog-preferences";
const COUNTER_KEY = "esrat-travel-blog-counter";
const BLOG_POSTS_URL = "posts.json";
const GALLERY_ITEMS_URL = "gallery.json";
const BLOG_ADMIN_POSTS_KEY = "adminPosts";
const BLOG_HIDDEN_POSTS_KEY = "hiddenPosts";
const BLOG_EDITED_POSTS_KEY = "editedPosts";

function makeId() {
    return crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function slugify(value) {
    return String(value || "post")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "post";
}

function normalizePosts(posts) {
    return posts.map(post => ({
        id: post.id || makeId(),
        title: post.title || "Untitled Post",
        content: post.content || "",
        image: post.image || "images/beach.jpg",
        createdAt: post.createdAt || new Date().toISOString()
    }));
}

function readStoredPosts() {
    try {
        const raw = localStorage.getItem(USER_POSTS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        const normalized = Array.isArray(parsed) ? normalizePosts(parsed) : [];

        if (!raw || !Array.isArray(parsed) || parsed.length === 0) {
            const seeded = normalizePosts(DEFAULT_POSTS);
            localStorage.setItem(USER_POSTS_KEY, JSON.stringify(seeded));
            return seeded;
        }

        localStorage.setItem(USER_POSTS_KEY, JSON.stringify(normalized));
        return normalized;
    } catch {
        const seeded = normalizePosts(DEFAULT_POSTS);
        localStorage.setItem(USER_POSTS_KEY, JSON.stringify(seeded));
        return [];
    }
}

function getAllPosts() {
    return readStoredPosts();
}

function renderFeaturedPosts() {
    const featuredContainer = document.getElementById("featured-posts");
    if (!featuredContainer) {
        return;
    }

    featuredContainer.innerHTML = "";
    getAllPosts().slice(0, 4).forEach(post => {
        const card = document.createElement("div");
        card.className = "card";
        card.setAttribute('data-post-id', post.id);
        card.innerHTML = `
            <img src="${post.image}" alt="${post.title}">
            <h3>${post.title}</h3>
            <p>${post.content}</p>
        `;
        featuredContainer.appendChild(card);
    });
}

async function loadAllBlogPosts() {
    let staticPosts = [];

    try {
        const response = await fetch(BLOG_POSTS_URL);
        const parsedPosts = await response.json();
        staticPosts = Array.isArray(parsedPosts) ? parsedPosts : [];
    } catch (error) {
        console.warn("posts.json not found or failed to load", error);
    }

    const hiddenPosts = JSON.parse(localStorage.getItem(BLOG_HIDDEN_POSTS_KEY) || "[]").map(String);
    const editedPosts = JSON.parse(localStorage.getItem(BLOG_EDITED_POSTS_KEY) || "{}");
    const adminPosts = JSON.parse(localStorage.getItem(BLOG_ADMIN_POSTS_KEY) || "[]");

    const normalizePost = (post, fallbackSource = "static", fallbackDate = "") => {
        const title = post.title || "Untitled";
        const description = post.description || post.excerpt || post.body || post.content || "";
        const image = post.image || post.img || "";
        const date = post.date || fallbackDate || "";
        const source = post.source || fallbackSource;
        const id = post.id || post.slug || slugify(title);

        return {
            ...post,
            id: String(id),
            title,
            description,
            content: post.content || description,
            image,
            date,
            source
        };
    };

    staticPosts = staticPosts.map((post) => {
        const normalized = normalizePost(post, "static");
        const editedPost = editedPosts[String(normalized.id)];
        return editedPost ? normalizePost({ ...normalized, ...editedPost, id: normalized.id, source: "static" }, "static") : normalized;
    });

    const staticIds = new Set(staticPosts.map((post) => String(post.id)));
    const uniqueAdminPosts = adminPosts
        .map((post) => normalizePost({ ...post, source: "admin" }, "admin", new Date().toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        })))
        .filter((post) => !staticIds.has(String(post.id)));

    return [...uniqueAdminPosts, ...staticPosts].filter((post) => !hiddenPosts.includes(String(post.id)));
}

function renderBlogPosts(posts) {
    const postsContainer = document.getElementById("postsContainer");
    if (!postsContainer) {
        return;
    }

    if (!Array.isArray(posts)) {
        loadAllBlogPosts()
            .then((loadedPosts) => renderBlogPosts(loadedPosts))
            .catch((error) => {
                console.warn("Unable to load blog posts", error);
                renderBlogPosts([]);
            });
        return;
    }

    postsContainer.innerHTML = "";
    if (!posts.length) {
        postsContainer.innerHTML = '<div class="empty-state">No posts yet.</div>';
        return;
    }

    posts.forEach(post => {
        const article = document.createElement("article");
        article.className = "blog-article";
        article.setAttribute('data-post-id', post.id);
        article.innerHTML = `
            <h3>${post.title}</h3>
            ${post.image ? `<img src="${post.image}" alt="${post.title}">` : ""}
            <p>${post.description || post.content || ""}</p>
            ${post.date ? `<p class="post-date">${post.date}</p>` : ""}
        `;
        postsContainer.appendChild(article);
    });

    if (typeof updateAllCommentSections === "function") {
        updateAllCommentSections();
    }
}

function normalizeGalleryItems(items) {
    return items.map(item => ({
        title: item.title || "Untitled",
        category: item.category || "",
        image: item.image || item.img || "images/beach.jpg"
    }));
}

async function loadGalleryItems() {
    try {
        const blogPosts = await loadAllBlogPosts();
        const blogGalleryItems = Array.isArray(blogPosts)
            ? normalizeGalleryItems(
                blogPosts
                    .filter(post => post.image)
                    .map(post => ({
                        title: post.title,
                        category: post.category || post.source || "",
                        image: post.image
                    }))
            )
            : [];

        if (blogGalleryItems.length > 0) {
            return blogGalleryItems;
        }
    } catch (error) {
        console.warn("Unable to load blog images for gallery", error);
    }

    try {
        const response = await fetch(GALLERY_ITEMS_URL);
        const parsedItems = await response.json();
        if (Array.isArray(parsedItems) && parsedItems.length > 0) {
            return normalizeGalleryItems(parsedItems);
        }
    } catch (error) {
        console.warn("gallery.json not found or failed to load", error);
    }

    return normalizeGalleryItems(DEFAULT_GALLERY_ITEMS);
}

async function renderGallery() {
    const galleryContainer = document.getElementById("galleryContainer");
    if (!galleryContainer) {
        return;
    }

    galleryContainer.innerHTML = "";
    const galleryItems = await loadGalleryItems();
    galleryItems.forEach(item => {
        const card = document.createElement("div");
        card.className = "gallery-card";
        card.innerHTML = `
            <img src="${item.image}" alt="${item.title}">
            <p>${item.title}</p>
        `;
        galleryContainer.appendChild(card);
    });
}

// Initialize theme on page load
document.addEventListener("DOMContentLoaded", () => {
    // Disable transitions during initial theme setup to prevent animation on load
    document.documentElement.classList.add('no-transition');
    
    // Initialize existing features
    renderFeaturedPosts();
    renderBlogPosts();
    renderGallery();
    initPreferencesForm();
    initCounterFeature();
    initTipsToggle();
    initMotivationalQuotes();
    initContactFeatures();
    initCategoryDropdown();
    
    // ONE clean theme toggle listener
    (function initTheme() {
        const btn = document.getElementById('theme-toggle');
        if (!btn) return;
        
        // Apply saved theme (already loaded by FOUC script, but sync button)
        const saved = localStorage.getItem(THEME_KEY) || 'light';
        btn.textContent = saved === 'dark' ? '☀️' : '🌙';
        
        // ONE listener only
        btn.addEventListener('click', function handleTheme() {
            const isDark = document.documentElement.classList.toggle('dark-mode');
            document.body.classList.toggle('dark-mode', isDark);
            btn.textContent = isDark ? '☀️' : '🌙';
            localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
        });
    })();
    
    // Re-enable transitions after setup
    requestAnimationFrame(() => {
        document.documentElement.classList.remove('no-transition');
    });
});

/* ====== CATEGORY DROPDOWN ====== */
function initCategoryDropdown() {
    const categoryBtn = document.getElementById("category-btn");
    if (categoryBtn) {
        categoryBtn.addEventListener("click", (e) => {
            e.preventDefault();
        });
    }
    
    // Handle dropdown link clicks
    const dropdownLinks = document.querySelectorAll(".dropdown-menu a");
    dropdownLinks.forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const category = link.textContent;
            alert(`Filter by: ${category}\n(This feature can be expanded to filter posts)`);
        });
    });
}

/* ====== PREFERENCES FORM ====== */
function initPreferencesForm() {
    const prefsForm = document.getElementById("preferencesForm");
    const clearPrefsBtn = document.getElementById("clear-prefs-btn");
    const prefsStatus = document.getElementById("prefs-status");

    if (!prefsForm) return;

    // Load saved preferences onto the form
    loadPreferences();

    prefsForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const name = document.getElementById("pref-name").value.trim();
        const email = document.getElementById("pref-email").value.trim();
        const password = document.getElementById("pref-password").value;

        if (!name) return showMessage(prefsStatus, "❌ Please enter your name", "error");
        if (!email || !email.includes("@")) return showMessage(prefsStatus, "❌ Please enter a valid email", "error");
        if (!password || password.length < 4) return showMessage(prefsStatus, "❌ Password must be at least 4 characters", "error");

        const newsletter = Array.from(document.querySelectorAll('input[name="newsletter"]:checked')).map(cb => cb.value);
        const destination = document.querySelector('input[name="destination"]:checked')?.value || "";
        const category = document.getElementById("pref-category").value || "";

        const preferences = {
            name,
            email,
            password: btoa(password),
            newsletter,
            destination,
            category,
            savedAt: new Date().toISOString()
        };

        localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
        showMessage(prefsStatus, `✅ Preferences saved! Welcome back, ${name}! 🎉`, "success");

        setTimeout(() => {
            prefsForm.reset();
            prefsStatus.textContent = "";
        }, 2000);
    });

    if (clearPrefsBtn) {
        clearPrefsBtn.addEventListener("click", () => {
            if (!confirm("Are you sure you want to clear all preferences?")) return;
            localStorage.removeItem(PREFERENCES_KEY);
            prefsForm.reset();
            showMessage(prefsStatus, "🗑️ Preferences cleared", "success");
            setTimeout(() => { prefsStatus.textContent = ""; }, 2000);
        });
    }
}

function initPreferencesFormContact() {
    const prefsForm = document.getElementById("preferencesForm-contact");
    const clearPrefsBtn = document.getElementById("clear-prefs-btn-contact");
    const prefsStatus = document.getElementById("prefs-status-contact");

    if (!prefsForm) return;

    loadPreferencesContact();

    prefsForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const name = document.getElementById("pref-name-contact").value.trim();
        const email = document.getElementById("pref-email-contact").value.trim();
        const password = document.getElementById("pref-password-contact").value;

        if (!name) return showMessage(prefsStatus, "❌ Please enter your name", "error");
        if (!email || !email.includes("@")) return showMessage(prefsStatus, "❌ Please enter a valid email", "error");
        if (!password || password.length < 4) return showMessage(prefsStatus, "❌ Password must be at least 4 characters", "error");

        const newsletter = Array.from(document.querySelectorAll('input[name="newsletter"]:checked')).map(cb => cb.value);
        const destination = document.querySelector('input[name="destination"]:checked')?.value || "";
        const category = document.getElementById("pref-category-contact").value || "";

        const preferences = {
            name,
            email,
            password: btoa(password),
            newsletter,
            destination,
            category,
            savedAt: new Date().toISOString()
        };

        localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
        showMessage(prefsStatus, `✅ Preferences saved! Welcome back, ${name}! 🎉`, "success");

        setTimeout(() => { prefsForm.reset(); prefsStatus.textContent = ""; }, 2000);
    });

    if (clearPrefsBtn) {
        clearPrefsBtn.addEventListener("click", () => {
            if (!confirm("Are you sure you want to clear all preferences?")) return;
            localStorage.removeItem(PREFERENCES_KEY);
            prefsForm.reset();
            showMessage(prefsStatus, "🗑️ Preferences cleared", "success");
            setTimeout(() => { prefsStatus.textContent = ""; }, 2000);
        });
    }
}

function loadPreferencesContact() {
    const saved = localStorage.getItem(PREFERENCES_KEY);
    if (!saved) return;

    try {
        const prefs = JSON.parse(saved);
        if (document.getElementById("pref-name-contact")) document.getElementById("pref-name-contact").value = prefs.name || "";
        if (document.getElementById("pref-email-contact")) document.getElementById("pref-email-contact").value = prefs.email || "";
        if (prefs.category && document.getElementById("pref-category-contact")) document.getElementById("pref-category-contact").value = prefs.category;
        (prefs.newsletter || []).forEach(value => {
            const checkbox = document.querySelector(`input[name="newsletter"][value="${value}"]`);
            if (checkbox) checkbox.checked = true;
        });
        if (prefs.destination) {
            const radio = document.querySelector(`input[name="destination"][value="${prefs.destination}"]`);
            if (radio) radio.checked = true;
        }
    } catch (e) { console.error("Error loading preferences:", e); }
}

function loadPreferences() {
    const saved = localStorage.getItem(PREFERENCES_KEY);
    if (!saved) return;

    try {
        const prefs = JSON.parse(saved);
        if (document.getElementById("pref-name")) document.getElementById("pref-name").value = prefs.name || "";
        if (document.getElementById("pref-email")) document.getElementById("pref-email").value = prefs.email || "";
        if (prefs.category && document.getElementById("pref-category")) document.getElementById("pref-category").value = prefs.category;
        (prefs.newsletter || []).forEach(value => {
            const checkbox = document.querySelector(`input[name="newsletter"][value="${value}"]`);
            if (checkbox) checkbox.checked = true;
        });
        if (prefs.destination) {
            const radio = document.querySelector(`input[name="destination"][value="${prefs.destination}"]`);
            if (radio) radio.checked = true;
        }
    } catch (e) { console.error("Error loading preferences:", e); }
}

function showMessage(element, message, type) {
    if (!element) return;
    element.textContent = message;
    element.className = `status-message ${type}`;
    element.style.display = "block";
}

function initAuthTabs() {
    const tabButtons = document.querySelectorAll("[data-auth-tab]");
    const loginBody = document.getElementById("loginBody");
    const signupBody = document.getElementById("signupBody");

    if (!tabButtons.length || !loginBody || !signupBody) return;

    function activateTab(tabName) {
        tabButtons.forEach((button) => {
            const isActive = button.dataset.authTab === tabName;
            button.classList.toggle("active", isActive);
            button.setAttribute("aria-selected", String(isActive));
        });

        loginBody.classList.toggle("active", tabName === "login");
        signupBody.classList.toggle("active", tabName === "signup");
    }

    tabButtons.forEach((button) => {
        button.addEventListener("click", () => activateTab(button.dataset.authTab));
    });

    activateTab(signupBody.classList.contains("active") ? "signup" : "login");
}

function initPasswordToggles() {
    document.querySelectorAll("[data-toggle-password]").forEach((toggle) => {
        const toggleVisibility = () => {
            const input = document.getElementById(toggle.dataset.togglePassword);
            if (!input) return;
            const shouldShow = input.type === "password";
            input.type = shouldShow ? "text" : "password";
            toggle.textContent = shouldShow ? "🙈" : "👁";
        };

        toggle.addEventListener("click", toggleVisibility);
        toggle.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                toggleVisibility();
            }
        });
    });
}

function loadRememberedLogin() {
    const loginField = document.getElementById("loginEmail");
    const rememberCheckbox = document.getElementById("remember");
    const rememberedValue = localStorage.getItem(REMEMBERED_LOGIN_KEY);

    if (loginField && rememberedValue) {
        loginField.value = rememberedValue;
    }

    if (rememberCheckbox) {
        rememberCheckbox.checked = Boolean(rememberedValue);
    }
}

/* ====== SIMPLE CLIENT AUTH (localStorage) ====== */
const USERS_KEY = "esrat-travel-blog-users";
const CURRENT_USER_KEY = "currentUser";
const REMEMBERED_LOGIN_KEY = "esrat-travel-blog-remembered-login";

function isValidAuthIdentifier(value) {
    const trimmed = value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phonePattern = /^[+]?\d[\d\s-]{6,}$/;
    return emailPattern.test(trimmed) || phonePattern.test(trimmed);
}

async function hashString(str) {
    const enc = new TextEncoder();
    const data = enc.encode(str);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function getUsers() {
    try {
        const raw = localStorage.getItem(USERS_KEY) || '[]';
        return JSON.parse(raw);
    } catch {
        return [];
    }
}

function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

async function registerUser({ name, email, password, region }) {
    const users = getUsers();
    if (users.some(u => u.email === email)) {
        throw new Error('Email already registered');
    }
    const passwordHash = await hashString(password);
    const user = { id: makeId(), name, email, region: region || "", passwordHash, createdAt: new Date().toISOString() };
    users.push(user);
    saveUsers(users);
    setCurrentUser(user.id);
    return user;
}

async function loginUser({ email, password }) {
    const users = getUsers();
    const user = users.find(u => String(u.email) === String(email));
    if (!user) throw new Error('No user with that email');
    const passwordHash = await hashString(password);
    // Support both modern hashed passwords and legacy plain-text passwords.
    if (user.passwordHash) {
        if (passwordHash !== user.passwordHash) throw new Error('Invalid credentials');
    } else if (user.password) {
        // legacy account using plain password — accept and upgrade to hashed password
        if (password !== user.password) throw new Error('Invalid credentials');
        try {
            user.passwordHash = passwordHash;
            delete user.password;
            saveUsers(users);
        } catch (e) { /* ignore save failures */ }
    } else {
        throw new Error('Invalid credentials');
    }
    setCurrentUser(user.id);
    return user;
}

function logoutUser() {
    localStorage.removeItem(CURRENT_USER_KEY);
    updateNavAuthLink();
}

function setCurrentUser(id) {
    localStorage.setItem(CURRENT_USER_KEY, id);
    updateNavAuthLink();
}

function getCurrentUser() {
    const id = localStorage.getItem(CURRENT_USER_KEY);
    if (!id) return null;
    const users = getUsers();
    const user = users.find(u => u.id === id) || null;
    if (user) return user;

    if (id === 'admin' && localStorage.getItem('isAdmin') === 'true') {
        try {
            return JSON.parse(localStorage.getItem('user') || 'null');
        } catch {
            return null;
        }
    }

    return null;
}

function updateNavAuthLink() {
    const link = document.getElementById('nav-auth-link');
    if (!link) return;
    const user = getCurrentUser();
    if (user) {
        link.textContent = 'Dashboard';
        link.href = 'dashboard.html';
    } else {
        link.textContent = 'Login';
        link.href = 'login.html';
    }
}

function initAuthForms() {
    const signupForm = document.getElementById('signupForm');
    const loginForm = document.getElementById('loginForm');

    loadRememberedLogin();

    if (signupForm) {
        const status = document.getElementById('signupStatus');
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('signupName').value.trim();
            const region = document.getElementById('signupRegion')?.value || '';
            const email = document.getElementById('signupEmail').value.trim();
            const password = document.getElementById('signupPassword').value;
            const password2 = document.getElementById('signupPassword2').value;
            if (!name) return showMessage(status, 'Please enter your name', 'error');
            if (!region) return showMessage(status, 'Please select your region', 'error');
            if (!email || !isValidAuthIdentifier(email)) return showMessage(status, 'Please enter a valid email or phone number', 'error');
            if (!password || password.length < 4) return showMessage(status, 'Password too short', 'error');
            if (password !== password2) return showMessage(status, 'Passwords do not match', 'error');
            try {
                await registerUser({ name, email, password, region });
                showMessage(status, '✅ Account created — redirecting...', 'success');
                setTimeout(() => { location.href = 'dashboard.html'; }, 900);
            } catch (err) { showMessage(status, err.message, 'error'); }
        });
    }

    if (loginForm) {
        const status = document.getElementById('loginStatus');
        const rememberCheckbox = document.getElementById('remember');
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;
            if (!email || !password) return showMessage(status, 'Enter email or phone number and password', 'error');
            if (!isValidAuthIdentifier(email)) return showMessage(status, 'Please enter a valid email or phone number', 'error');
            try {
                await loginUser({ email, password });
                if (rememberCheckbox?.checked) {
                    localStorage.setItem(REMEMBERED_LOGIN_KEY, email);
                } else {
                    localStorage.removeItem(REMEMBERED_LOGIN_KEY);
                }
                showMessage(status, '✅ Login successful — redirecting...', 'success');
                setTimeout(() => { location.href = 'dashboard.html'; }, 700);
            } catch (err) { showMessage(status, err.message, 'error'); }
        });
    }
}

// Initialize auth UI on load
document.addEventListener('DOMContentLoaded', () => {
    updateNavAuthLink();
    initAuthTabs();
    initPasswordToggles();
    initAuthForms();
});

/* ====== COUNTER FEATURE ====== */
function initCounterFeature() {
    const counterDisplay = document.getElementById("travelCounter");
    const incrementBtn = document.getElementById("increment-counter");
    const decrementBtn = document.getElementById("decrement-counter");
    const resetBtn = document.getElementById("reset-counter");
    
    if (!counterDisplay) return;
    
    // Load counter from localStorage
    let counter = parseInt(localStorage.getItem(COUNTER_KEY)) || 0;
    updateCounterDisplay(counter);
    
    function updateCounterDisplay(value) {
        counterDisplay.textContent = value;
        localStorage.setItem(COUNTER_KEY, value);
        
        // Add animation
        counterDisplay.style.transform = "scale(1.2)";
        setTimeout(() => {
            counterDisplay.style.transform = "scale(1)";
        }, 200);
    }
    
    if (incrementBtn) {
        incrementBtn.addEventListener("click", () => {
            counter++;
            updateCounterDisplay(counter);
        });
    }
    
    if (decrementBtn) {
        decrementBtn.addEventListener("click", () => {
            if (counter > 0) {
                counter--;
                updateCounterDisplay(counter);
            }
        });
    }
    
    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            if (confirm("Reset counter to 0?")) {
                counter = 0;
                updateCounterDisplay(counter);
            }
        });
    }
}

/* ====== TIPS TOGGLE (Show/Hide) ====== */
function initTipsToggle() {
    const toggleTipsBtn = document.getElementById("toggle-tips");
    const tipsContent = document.getElementById("tipsContent");
    
    if (!toggleTipsBtn) return;
    
    let isShown = false;
    
    toggleTipsBtn.addEventListener("click", () => {
        isShown = !isShown;
        
        if (isShown) {
            tipsContent.classList.add("show");
            toggleTipsBtn.textContent = "Hide Tips";
            toggleTipsBtn.style.background = "#d32f2f";
        } else {
            tipsContent.classList.remove("show");
            toggleTipsBtn.textContent = "Show Tips";
            toggleTipsBtn.style.background = "#00aaff";
        }
    });
}

/* ====== MOTIVATIONAL QUOTES ====== */
function initMotivationalQuotes() {
    const quoteBtn = document.getElementById("new-quote-btn");
    const quoteText = document.getElementById("motivationalText");
    
    if (!quoteBtn) return;
    
    function getRandomQuote() {
        return MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
    }
    
    quoteBtn.addEventListener("click", () => {
        quoteText.style.opacity = "0";
        
        setTimeout(() => {
            quoteText.textContent = getRandomQuote();
            quoteText.style.opacity = "1";
        }, 200);
    });
}

/* ====== CONTACT FORM FEATURES ====== */
function initContactFeatures() {
    const contactForm = document.getElementById("contactForm");
    const toggleExtraBtn = document.getElementById("toggle-extra");
    const extraInfo = document.getElementById("extraInfo");
    
    // Handle show/hide of submission guidelines
    if (toggleExtraBtn) {
        let isShown = false;
        
        toggleExtraBtn.addEventListener("click", () => {
            isShown = !isShown;
            
            if (isShown) {
                extraInfo.style.display = "block";
                toggleExtraBtn.textContent = "📌 Hide Submission Guidelines";
            } else {
                extraInfo.style.display = "none";
                toggleExtraBtn.textContent = "📌 Show Submission Guidelines";
            }
        });
    }
    
    // Handle contact form submission
    if (contactForm) {
        contactForm.addEventListener("submit", e => {
            e.preventDefault();
            
            // Get form values
            const name = document.getElementById("name").value.trim();
            const email = document.getElementById("email").value.trim();
            const message = document.getElementById("message").value.trim();
            
            // Validate empty fields
            if (!name || !email || !message) {
                alert("❌ Please fill in all required fields!");
                return;
            }
            
            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                alert("❌ Please enter a valid email address!");
                return;
            }
            
            // Collect checked interests
            const interests = Array.from(document.querySelectorAll('input[name="interest"]:checked'))
                .map(cb => cb.value);
            
            const priority = document.querySelector('input[name="priority"]:checked')?.value;
            const subject = document.getElementById("subject").value;
            
            try {
                const rawMessages = localStorage.getItem(MESSAGES_KEY);
                const parsedMessages = rawMessages ? JSON.parse(rawMessages) : [];
                const messages = Array.isArray(parsedMessages) ? parsedMessages : [];
                
                messages.unshift({
                    id: makeId(),
                    name,
                    email,
                    message,
                    interests,
                    priority,
                    subject,
                    createdAt: new Date().toISOString()
                });
                
                localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
            } catch (err) {
                console.error("Error saving message:", err);
                localStorage.setItem(MESSAGES_KEY, JSON.stringify([{
                    id: makeId(),
                    name,
                    email,
                    message,
                    interests,
                    priority,
                    subject,
                    createdAt: new Date().toISOString()
                }]));
            }
            
            // Show success message
            const responseMsg = document.getElementById("responseMsg");
            responseMsg.textContent = `✅ Thanks, ${name}! Your message was saved. We'll get back to you soon! 📧`;
            responseMsg.style.color = "green";
            
            // Reset form
            contactForm.reset();
            
            // Clear message after 4 seconds
            setTimeout(() => {
                responseMsg.textContent = "";
            }, 4000);
        });
    }
}

/* ====== RESPONSIVE NAVIGATION ====== */
const menuToggle = document.getElementById("mobile-menu");
const navLinks = document.querySelector(".nav-links");
if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
        navLinks.classList.toggle("active");
    });
    
    // Close menu when a link is clicked
    navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("active");
        });
    });
}