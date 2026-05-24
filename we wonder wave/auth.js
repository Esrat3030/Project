(() => {
    const AUTH_USER_KEY = "esrat-travel-blog-auth-user";
    const AUTH_SECRET_KEY = "esrat-travel-blog-auth-secret";
    const CURRENT_USER_KEY = "currentUser";
    const LEGACY_THEME_KEY = "esrat-travel-blog-theme";
    const THEME_KEY = "theme";
    const isAdminPage = /(^|[\\/])admin\.html$/i.test(window.location.pathname);

    const authState = {
        user: null,
        isLoggedIn: false,
        activeTab: "login",
        authShell: null,
        loginButton: null,
        avatarButton: null,
        dropdown: null,
        authModal: null,
        profileModal: null,
    };

    function readJson(key, fallback = null) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch {
            return fallback;
        }
    }

    function writeJson(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    function makeId() {
        return crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }

    function trimValue(value) {
        return String(value || "").trim();
    }

    function getTheme() {
        return localStorage.getItem(THEME_KEY) || localStorage.getItem(LEGACY_THEME_KEY) || "light";
    }

    function syncTheme(theme) {
        const normalizedTheme = theme === "dark" ? "dark" : "light";
        localStorage.setItem(THEME_KEY, normalizedTheme);
        localStorage.setItem(LEGACY_THEME_KEY, normalizedTheme);
        document.documentElement.setAttribute("data-theme", normalizedTheme);
        document.documentElement.classList.toggle("dark-mode", normalizedTheme === "dark");
        document.body.classList.toggle("dark-mode", normalizedTheme === "dark");

        const themeButton = document.getElementById("theme-toggle");
        if (themeButton) {
            themeButton.textContent = normalizedTheme === "dark" ? "☀️" : "🌙";
        }
    }

    function syncThemeFromPage() {
        syncTheme(getTheme());
    }

    function hashString(input) {
        let hash = 0;
        for (let index = 0; index < input.length; index += 1) {
            hash = ((hash << 5) - hash + input.charCodeAt(index)) | 0;
        }
        return Math.abs(hash);
    }

    function colorFromUsername(username) {
        const safeUsername = trimValue(username) || "guest";
        const hash = hashString(safeUsername.toLowerCase());
        const hue = hash % 360;
        return {
            background: `hsl(${hue} 70% 88%)`,
            foreground: `hsl(${hue} 55% 18%)`,
        };
    }

    function getInitials(name, username) {
        const parts = trimValue(name).split(/\s+/).filter(Boolean);
        if (parts.length >= 2) {
            return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
        }

        const fallback = trimValue(username) || trimValue(name) || "U";
        return fallback.slice(0, 2).toUpperCase();
    }

    function formatTimestamp(value) {
        if (!value) {
            return "Never";
        }

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return "Never";
        }

        const day = String(date.getDate()).padStart(2, "0");
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const hours = String(date.getHours()).padStart(2, "0");
        const minutes = String(date.getMinutes()).padStart(2, "0");
        return `${day}/${month} ${hours}:${minutes}`;
    }

    function getStoredUser() {
        const user = readJson(AUTH_USER_KEY, null);
        if (!user || typeof user !== "object") {
            return null;
        }

        return {
            id: trimValue(user.id),
            name: trimValue(user.name),
            username: trimValue(user.username),
            email: trimValue(user.email),
            region: trimValue(user.region),
            lastLogout: trimValue(user.lastLogout),
            lastLogin: trimValue(user.lastLogin),
        };
    }

    function getAdminUser() {
        if (localStorage.getItem("isAdmin") !== "true") {
            return null;
        }

        const user = readJson("user", null);
        if (!user || typeof user !== "object") {
            return null;
        }

        return {
            id: trimValue(user.id) || "admin",
            name: trimValue(user.name) || "Admin",
            username: trimValue(user.username) || "admin",
            email: trimValue(user.email) || "admin@wewonderwave.com",
            region: trimValue(user.region) || "Admin",
            lastLogout: trimValue(user.lastLogout),
            lastLogin: trimValue(user.lastLogin),
        };
    }

    function getStoredSecret() {
        const secret = readJson(AUTH_SECRET_KEY, null);
        if (!secret || typeof secret !== "object") {
            return null;
        }

        return {
            username: trimValue(secret.username),
            password: trimValue(secret.password),
        };
    }

    function persistUser(user) {
        writeJson(AUTH_USER_KEY, user);
    }

    function persistSecret(username, password) {
        writeJson(AUTH_SECRET_KEY, { username, password });
    }

    function setLoggedIn(value) {
        authState.isLoggedIn = Boolean(value);
        authState.user = authState.isLoggedIn ? (getAdminUser() || getStoredUser()) : null;
        if (authState.isLoggedIn && authState.user) {
            localStorage.setItem(CURRENT_USER_KEY, authState.user.id || authState.user.username || authState.user.email || "admin");
        } else {
            localStorage.removeItem(CURRENT_USER_KEY);
        }
        document.dispatchEvent(new CustomEvent('authStateChanged', { 
            detail: { isLoggedIn: authState.isLoggedIn, user: authState.user } 
        }));
    }

    function readAuthSession() {
        const currentUserId = trimValue(localStorage.getItem(CURRENT_USER_KEY));
        const user = getAdminUser() || getStoredUser();
        authState.user = user;
        authState.isLoggedIn = Boolean(user && currentUserId && (currentUserId === (user.id || "") || currentUserId === "admin" || localStorage.getItem("isAdmin") === "true"));
        return authState;
    }

    function getCurrentUser() {
        if (!authState.isLoggedIn) {
            return null;
        }

        return authState.user ? { ...authState.user } : null;
    }

    function saveCurrentUserChanges(nextUser) {
        const mergedUser = {
            ...getStoredUser(),
            ...nextUser,
        };

        persistUser(mergedUser);
        authState.user = getStoredUser();
        renderAuthState();
    }

    function setFieldError(form, fieldName, message) {
        const errorNode = form.querySelector(`[data-error-for="${fieldName}"]`);
        const inputNode = form.querySelector(`[name="${fieldName}"]`);

        if (errorNode) {
            errorNode.textContent = message || "";
        }

        if (inputNode) {
            inputNode.setAttribute("aria-invalid", message ? "true" : "false");
        }
    }

    function clearFormErrors(form) {
        form.querySelectorAll("[data-error-for]").forEach((node) => {
            node.textContent = "";
        });

        form.querySelectorAll("[aria-invalid]").forEach((node) => {
            node.removeAttribute("aria-invalid");
        });
    }

    function setStatus(node, message, kind = "") {
        if (!node) {
            return;
        }

        node.textContent = message || "";
        node.dataset.kind = kind;
    }

    // ✅ FIX 1: removed hard guard on themeButton — only bail if nav is missing
    function buildNavControls() {
        const nav = document.querySelector("nav");
        if (!nav) {
            return null;
        }

        const themeButton = document.getElementById("theme-toggle");

        let shell = nav.querySelector(".auth-shell");
        if (!shell) {
            shell = document.createElement("div");
            shell.className = "auth-shell";

            const loginButton = document.createElement("button");
            loginButton.type = "button";
            loginButton.className = "auth-trigger auth-trigger--login";
            loginButton.textContent = "Login / Sign Up";
            loginButton.setAttribute("data-auth-login", "true");
            shell.appendChild(loginButton);

            const avatarButton = document.createElement("button");
            avatarButton.type = "button";
            avatarButton.className = "auth-trigger auth-trigger--avatar";
            avatarButton.setAttribute("data-auth-avatar", "true");
            avatarButton.hidden = true;
            avatarButton.setAttribute("aria-label", "Open profile menu");
            shell.appendChild(avatarButton);

            const dropdown = document.createElement("div");
            dropdown.className = "auth-dropdown";
            dropdown.hidden = true;
            dropdown.innerHTML = `
                <div class="auth-dropdown__inner">
                    <div class="auth-dropdown__hero">
                        <div class="auth-avatar auth-avatar--large" data-auth-dropdown-avatar></div>
                        <div class="auth-dropdown__name" data-auth-name></div>
                        <div class="auth-dropdown__handle" data-auth-handle></div>
                    </div>
                    <div class="auth-dropdown__divider"></div>
                    <div class="auth-dropdown__meta">
                        <div class="auth-dropdown__meta-row"><span>Email</span><strong data-auth-email></strong></div>
                        <div class="auth-dropdown__meta-row"><span>Region</span><strong data-auth-region></strong></div>
                        <div class="auth-dropdown__meta-row"><span>Last logout</span><strong data-auth-last-logout></strong></div>
                    </div>
                    <div class="auth-dropdown__divider"></div>
                    <div class="auth-dropdown__actions">
                        <button type="button" class="auth-dropdown__action" data-auth-edit-profile>Edit Profile</button>
                        <button type="button" class="auth-dropdown__action auth-dropdown__action--logout" data-auth-logout>Logout</button>
                    </div>
                </div>
            `;
            shell.appendChild(dropdown);

            authState.authShell = shell;
            authState.loginButton = loginButton;
            authState.avatarButton = avatarButton;
            authState.dropdown = dropdown;

            let rightControls = nav.querySelector(".auth-nav-right");
            if (!rightControls) {
                rightControls = document.createElement("div");
                rightControls.className = "auth-nav-right";
                // ✅ FIX 1 (continued): safe-guard themeButton before appending
                if (themeButton) rightControls.appendChild(themeButton);
                rightControls.appendChild(shell);
                nav.appendChild(rightControls);
            }
        }

        return shell;
    }

    function buildAuthModal() {
        if (authState.authModal) {
            return authState.authModal;
        }

        const modal = document.createElement("div");
        modal.className = "auth-modal";
        modal.hidden = true;
        modal.innerHTML = `
            <div class="auth-modal__panel" role="dialog" aria-modal="true" aria-labelledby="authModalTitle">
                <div class="auth-modal__header">
                    <div>
                        <h2 class="auth-modal__title" id="authModalTitle">Welcome back</h2>
                        <p class="auth-modal__subtitle" id="authModalSubtitle">Login or create a new travel profile.</p>
                    </div>
                    <button type="button" class="auth-modal__close" data-auth-close-modal aria-label="Close authentication modal">✕</button>
                </div>
                <div class="auth-tabs" role="tablist" aria-label="Authentication tabs">
                    <button type="button" class="auth-tab is-active" data-auth-tab="login" role="tab" aria-selected="true">Login</button>
                    <button type="button" class="auth-tab" data-auth-tab="signup" role="tab" aria-selected="false">Sign Up</button>
                </div>
                <div class="auth-pane is-active" data-auth-pane="login" role="tabpanel">
                    <form class="auth-form" data-auth-form="login" novalidate>
                        <div class="auth-fields">
                            <div class="auth-field">
                                <label for="authLoginUsername">Username</label>
                                <input id="authLoginUsername" name="username" type="text" autocomplete="username">
                                <div class="auth-error" data-error-for="username"></div>
                            </div>
                            <div class="auth-field">
                                <label for="authLoginPassword">Password</label>
                                <input id="authLoginPassword" name="password" type="password" autocomplete="current-password">
                                <div class="auth-error" data-error-for="password"></div>
                            </div>
                        </div>
                        <div class="auth-status" data-auth-status="login"></div>
                        <div class="auth-actions">
                            <button type="submit" class="auth-submit">Login</button>
                        </div>
                    </form>
                </div>
                <div class="auth-pane" data-auth-pane="signup" role="tabpanel">
                    <form class="auth-form" data-auth-form="signup" novalidate>
                        <div class="auth-fields">
                            <div class="auth-field">
                                <label for="authSignupName">Full Name</label>
                                <input id="authSignupName" name="name" type="text" autocomplete="name">
                                <div class="auth-error" data-error-for="name"></div>
                            </div>
                            <div class="auth-field">
                                <label for="authSignupUsername">Username</label>
                                <input id="authSignupUsername" name="username" type="text" autocomplete="username">
                                <div class="auth-error" data-error-for="username"></div>
                            </div>
                            <div class="auth-field">
                                <label for="authSignupEmail">Email</label>
                                <input id="authSignupEmail" name="email" type="email" autocomplete="email">
                                <div class="auth-error" data-error-for="email"></div>
                            </div>
                            <div class="auth-field">
                                <label for="authSignupPassword">Password</label>
                                <input id="authSignupPassword" name="password" type="password" autocomplete="new-password">
                                <div class="auth-error" data-error-for="password"></div>
                            </div>
                            <div class="auth-field">
                                <label for="authSignupRegion">Region</label>
                                <input id="authSignupRegion" name="region" type="text" placeholder="e.g. Asia">
                                <div class="auth-error" data-error-for="region"></div>
                            </div>
                        </div>
                        <div class="auth-status" data-auth-status="signup"></div>
                        <div class="auth-actions">
                            <button type="submit" class="auth-submit">Sign Up</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        authState.authModal = modal;
        return modal;
    }

    function buildProfileModal() {
        if (authState.profileModal) {
            return authState.profileModal;
        }

        const modal = document.createElement("div");
        modal.className = "auth-profile-modal";
        modal.hidden = true;
        modal.innerHTML = `
            <div class="auth-profile-modal__panel" role="dialog" aria-modal="true" aria-labelledby="profileModalTitle">
                <div class="auth-profile-modal__header">
                    <div>
                        <h2 class="auth-profile-modal__title" id="profileModalTitle">Edit Profile</h2>
                        <p class="auth-profile-modal__subtitle">Update your saved travel profile details.</p>
                    </div>
                    <button type="button" class="auth-profile-modal__close" data-auth-close-profile aria-label="Close profile editor">✕</button>
                </div>
                <form class="auth-form" data-auth-form="profile" novalidate>
                    <div class="auth-fields">
                        <div class="auth-field">
                            <label for="authProfileName">Full Name</label>
                            <input id="authProfileName" name="name" type="text" autocomplete="name">
                            <div class="auth-error" data-error-for="name"></div>
                        </div>
                        <div class="auth-field">
                            <label for="authProfileUsername">Username</label>
                            <input id="authProfileUsername" name="username" type="text" autocomplete="username">
                            <div class="auth-error" data-error-for="username"></div>
                        </div>
                        <div class="auth-field">
                            <label for="authProfileEmail">Email</label>
                            <input id="authProfileEmail" name="email" type="email" autocomplete="email">
                            <div class="auth-error" data-error-for="email"></div>
                        </div>
                        <div class="auth-field">
                            <label for="authProfileRegion">Region</label>
                            <input id="authProfileRegion" name="region" type="text">
                            <div class="auth-error" data-error-for="region"></div>
                        </div>
                    </div>
                    <div class="auth-status" data-auth-status="profile"></div>
                    <div class="auth-actions">
                        <button type="button" class="auth-secondary" data-auth-cancel-profile>Cancel</button>
                        <button type="submit" class="auth-submit">Save Profile</button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modal);
        authState.profileModal = modal;
        return modal;
    }

    function setActiveTab(tabName) {
        authState.activeTab = tabName;

        const modal = authState.authModal;
        if (!modal) {
            return;
        }

        modal.querySelectorAll("[data-auth-tab]").forEach((button) => {
            const isActive = button.dataset.authTab === tabName;
            button.classList.toggle("is-active", isActive);
            button.setAttribute("aria-selected", isActive ? "true" : "false");
        });

        modal.querySelectorAll("[data-auth-pane]").forEach((pane) => {
            pane.classList.toggle("is-active", pane.dataset.authPane === tabName);
        });

        const title = modal.querySelector("#authModalTitle");
        const subtitle = modal.querySelector("#authModalSubtitle");
        if (title && subtitle) {
            if (tabName === "signup") {
                title.textContent = "Create account";
                subtitle.textContent = "Join the travel blog with a new profile.";
            } else {
                title.textContent = "Welcome back";
                subtitle.textContent = "Login or create a new travel profile.";
            }
        }
    }

    function openAuthModal(tabName = "login") {
        const modal = buildAuthModal();
        setActiveTab(tabName);
        clearFormErrors(modal.querySelector(`[data-auth-form="${tabName}"]`));
        setStatus(modal.querySelector(`[data-auth-status="${tabName}"]`), "");
        modal.hidden = false;
        modal.dataset.open = "true";
        modal.querySelector(`[data-auth-form="${tabName}"] input`)?.focus();
    }

    function closeAuthModal() {
        if (!authState.authModal) {
            return;
        }

        authState.authModal.hidden = true;
        delete authState.authModal.dataset.open;
        authState.authModal.querySelectorAll("[data-auth-status]").forEach((node) => setStatus(node, ""));
        authState.authModal.querySelectorAll("[data-error-for]").forEach((node) => {
            node.textContent = "";
        });
    }

    function openProfileModal() {
        const modal = buildProfileModal();
        const user = getStoredUser();
        if (!user) {
            return;
        }

        modal.hidden = false;
        modal.dataset.open = "true";
        clearFormErrors(modal.querySelector('[data-auth-form="profile"]'));
        setStatus(modal.querySelector('[data-auth-status="profile"]'), "");

        modal.querySelector("[name='name']").value = user.name || "";
        modal.querySelector("[name='username']").value = user.username || "";
        modal.querySelector("[name='email']").value = user.email || "";
        modal.querySelector("[name='region']").value = user.region || "";
        modal.querySelector("[name='name']").focus();
    }

    function closeProfileModal() {
        if (!authState.profileModal) {
            return;
        }

        authState.profileModal.hidden = true;
        delete authState.profileModal.dataset.open;
        authState.profileModal.querySelectorAll("[data-auth-status]").forEach((node) => setStatus(node, ""));
        authState.profileModal.querySelectorAll("[data-error-for]").forEach((node) => {
            node.textContent = "";
        });
    }

    function closeDropdown() {
        if (!authState.dropdown) {
            return;
        }

        authState.dropdown.hidden = true;
        if (authState.avatarButton) {
            authState.avatarButton.setAttribute("aria-expanded", "false");
        }
    }

    function toggleDropdown() {
        if (!authState.dropdown || !authState.isLoggedIn) {
            return;
        }

        const shouldOpen = authState.dropdown.hidden;
        closeAuthModal();
        closeProfileModal();
        authState.dropdown.hidden = !shouldOpen;
        authState.avatarButton?.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
    }

    function updateAvatarElement(button, user) {
        if (!button || !user) {
            return;
        }

        const initials = getInitials(user.name, user.username);
        const colors = colorFromUsername(user.username);
        button.textContent = initials;
        button.style.setProperty("--auth-avatar-bg", colors.background);
        button.style.setProperty("--auth-avatar-fg", colors.foreground);
    }

    function updateDropdownElement(dropdown, user) {
        if (!dropdown || !user) {
            return;
        }

        const initials = getInitials(user.name, user.username);
        const colors = colorFromUsername(user.username);

        const avatar = dropdown.querySelector("[data-auth-dropdown-avatar]");
        const name = dropdown.querySelector("[data-auth-name]");
        const handle = dropdown.querySelector("[data-auth-handle]");
        const email = dropdown.querySelector("[data-auth-email]");
        const region = dropdown.querySelector("[data-auth-region]");
        const lastLogout = dropdown.querySelector("[data-auth-last-logout]");

        if (avatar) {
            avatar.textContent = initials;
            avatar.style.setProperty("--auth-avatar-bg", colors.background);
            avatar.style.setProperty("--auth-avatar-fg", colors.foreground);
        }

        if (name) name.textContent = user.name || "Travel User";
        if (handle) handle.textContent = `@${user.username || "user"}`;
        if (email) email.textContent = user.email || "Not set";
        if (region) region.textContent = user.region || "Not set";
        if (lastLogout) lastLogout.textContent = formatTimestamp(user.lastLogout);
    }

    function renderAuthState() {
        const currentUserId = trimValue(localStorage.getItem(CURRENT_USER_KEY));
        const user = getAdminUser() || getStoredUser();
        const hasActiveSession = Boolean(user && currentUserId && (currentUserId === (user.id || "") || currentUserId === "admin" || localStorage.getItem("isAdmin") === "true"));
        authState.user = hasActiveSession ? user : null;
        authState.isLoggedIn = hasActiveSession;

        if (!authState.loginButton || !authState.avatarButton || !authState.dropdown) {
            return;
        }

        // ADD: Check if admin is logged in first
        const isAdminLoggedIn = localStorage.getItem('isAdmin') === 'true';
        const adminUser = getAdminUser() || authState.user;
        
        if (isAdminLoggedIn) {
            authState.loginButton.hidden = true;
            authState.avatarButton.hidden = false;
            authState.avatarButton.textContent = 'AD';
            authState.avatarButton.style.setProperty("--auth-avatar-bg", "hsl(0 70% 88%)");
            authState.avatarButton.style.setProperty("--auth-avatar-fg", "hsl(0 55% 18%)");
            authState.avatarButton.classList.add("auth-trigger--admin");
            authState.avatarButton.setAttribute("aria-expanded", "false");
            updateDropdownElement(authState.dropdown, adminUser || {
                name: "Admin",
                username: "admin",
                email: "admin@wewonderwave.com",
                region: "Admin",
                lastLogout: ""
            });
        } else if (authState.isLoggedIn && user) {
            authState.loginButton.hidden = true;
            authState.avatarButton.hidden = false;
            authState.avatarButton.classList.remove("auth-trigger--admin");
            updateAvatarElement(authState.avatarButton, user);
            updateDropdownElement(authState.dropdown, user);
            authState.avatarButton.setAttribute("aria-expanded", "false");
        } else {
            authState.loginButton.hidden = false;
            authState.avatarButton.hidden = true;
            closeDropdown();
        }
    }

    function updateAuthUI() {
        const currentUserId = trimValue(localStorage.getItem(CURRENT_USER_KEY));
        const user = getAdminUser() || getStoredUser();
        const shell = buildNavControls();
        if (!shell) {
            return;
        }

        const loginButton = authState.loginButton || shell.querySelector("[data-auth-login='true']");
        let avatarButton = authState.avatarButton || shell.querySelector("[data-auth-avatar='true']");

        if (!avatarButton) {
            avatarButton = document.createElement("button");
            avatarButton.type = "button";
            avatarButton.className = "auth-trigger auth-trigger--avatar";
            avatarButton.setAttribute("data-auth-avatar", "true");
            avatarButton.setAttribute("aria-label", "Open profile menu");
            avatarButton.hidden = true;
            shell.appendChild(avatarButton);
            authState.avatarButton = avatarButton;
        }

        if (localStorage.getItem("isAdmin") === "true" && currentUserId === "admin") {
            if (loginButton) loginButton.hidden = true;
            avatarButton.hidden = false;
            avatarButton.textContent = "AD";
            avatarButton.style.setProperty("--auth-avatar-bg", "hsl(0 70% 88%)");
            avatarButton.style.setProperty("--auth-avatar-fg", "hsl(0 55% 18%)");
        } else if (currentUserId && user) {
            const username = trimValue(user.username || user.name || currentUserId) || "U";
            const initials = username.slice(0, 2).toUpperCase();
            const colors = colorFromUsername(username);

            if (loginButton) loginButton.hidden = true;
            avatarButton.hidden = false;
            avatarButton.textContent = initials;
            avatarButton.style.setProperty("--auth-avatar-bg", colors.background);
            avatarButton.style.setProperty("--auth-avatar-fg", colors.foreground);
        } else {
            if (loginButton) loginButton.hidden = false;
            avatarButton.hidden = true;
        }
    }

    function validateEmail(value) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimValue(value));
    }

    function validatePassword(value) {
        return trimValue(value).length >= 6;
    }

    function handleLoginSubmit(event) {
        event.preventDefault();
        const form = event.currentTarget;
        const username = trimValue(form.elements.username.value);
        const password = trimValue(form.elements.password.value);
        const statusNode = authState.authModal.querySelector('[data-auth-status="login"]');

        clearFormErrors(form);
        setStatus(statusNode, "");

        let isValid = true;
        if (!username) {
            setFieldError(form, "username", "Username is required.");
            isValid = false;
        }
        if (!password) {
            setFieldError(form, "password", "Password is required.");
            isValid = false;
        }

        if (!isValid) {
            return;
        }

        const storedUser = getStoredUser();
        const storedSecret = getStoredSecret();

        if (!storedUser || !storedSecret || storedSecret.username !== username || storedSecret.password !== password) {
            setStatus(statusNode, "Username or password is incorrect.", "error");
            return;
        }

        const nextUser = {
            ...storedUser,
            lastLogin: new Date().toISOString(),
        };

        persistUser(nextUser);
        localStorage.setItem("auth_user", JSON.stringify(nextUser));
        setLoggedIn(true);
        
        // ADD: FIX 3A - Clear admin session when user logs in
        if (localStorage.getItem('isAdmin') === 'true') {
            localStorage.removeItem('isAdmin');
            sessionStorage.removeItem('We Wonder Wave -admin-session');
        }
        
        authState.user = getStoredUser();
        renderAuthState();
        closeAuthModal();
        closeProfileModal();
        closeDropdown();
    }

    function handleSignupSubmit(event) {
        event.preventDefault();
        const form = event.currentTarget;
        const statusNode = authState.authModal.querySelector('[data-auth-status="signup"]');
        const name = trimValue(form.elements.name.value);
        const username = trimValue(form.elements.username.value);
        const email = trimValue(form.elements.email.value);
        const password = trimValue(form.elements.password.value);
        const region = trimValue(form.elements.region.value);

        clearFormErrors(form);
        setStatus(statusNode, "");

        let isValid = true;
        if (!name) { setFieldError(form, "name", "Full name is required."); isValid = false; }
        if (!username) { setFieldError(form, "username", "Username is required."); isValid = false; }
        if (!email) { setFieldError(form, "email", "Email is required."); isValid = false; }
        else if (!validateEmail(email)) { setFieldError(form, "email", "Enter a valid email address."); isValid = false; }
        if (!password) { setFieldError(form, "password", "Password is required."); isValid = false; }
        else if (!validatePassword(password)) { setFieldError(form, "password", "Password must be at least 6 characters."); isValid = false; }
        if (!region) { setFieldError(form, "region", "Region is required."); isValid = false; }

        if (!isValid) {
            return;
        }

        const user = {
            id: makeId(),
            name,
            username,
            email,
            region,
            lastLogout: "",
            lastLogin: "",
        };

        persistUser(user);
        localStorage.setItem("auth_user", JSON.stringify(user));
        persistSecret(username, password);
        setLoggedIn(false);
        authState.user = getStoredUser();
        renderAuthState();
        setActiveTab("login");
        setStatus(authState.authModal.querySelector('[data-auth-status="login"]'), "Account created. Please log in.");
        form.reset();
        authState.authModal.querySelector("[data-auth-form='login'] [name='username']")?.focus();
    }

    function validateProfileForm(form) {
        clearFormErrors(form);
        let isValid = true;

        const name = trimValue(form.elements.name.value);
        const username = trimValue(form.elements.username.value);
        const email = trimValue(form.elements.email.value);
        const region = trimValue(form.elements.region.value);

        if (!name) { setFieldError(form, "name", "Full name is required."); isValid = false; }
        if (!username) { setFieldError(form, "username", "Username is required."); isValid = false; }
        if (!email) { setFieldError(form, "email", "Email is required."); isValid = false; }
        else if (!validateEmail(email)) { setFieldError(form, "email", "Enter a valid email address."); isValid = false; }
        if (!region) { setFieldError(form, "region", "Region is required."); isValid = false; }

        return { isValid, user: { name, username, email, region } };
    }

    function handleProfileSubmit(event) {
        event.preventDefault();
        const form = event.currentTarget;
        const statusNode = authState.profileModal.querySelector('[data-auth-status="profile"]');
        const { isValid, user } = validateProfileForm(form);

        setStatus(statusNode, "");
        if (!isValid) {
            return;
        }

        const existingUser = getStoredUser();
        const mergedUser = { ...existingUser, ...user };

        persistUser(mergedUser);

        const secret = getStoredSecret();
        if (secret) {
            persistSecret(mergedUser.username, secret.password);
        }

        authState.user = getStoredUser();
        renderAuthState();
        closeProfileModal();
        closeDropdown();
        setStatus(statusNode, "Profile updated successfully.");
    }

    function logoutUser() {
        const currentUser = getStoredUser();
        if (!currentUser) {
            setLoggedIn(false);
            renderAuthState();
            return;
        }

        const updatedUser = {
            ...currentUser,
            lastLogout: new Date().toISOString(),
        };

        localStorage.setItem("auth_last_logout", updatedUser.lastLogout);
        localStorage.removeItem("auth_user");
        localStorage.removeItem(CURRENT_USER_KEY);
        persistUser(updatedUser);
        setLoggedIn(false);
        authState.user = getStoredUser();
        renderAuthState();
        closeDropdown();
        closeAuthModal();
        closeProfileModal();
    }

    function attachListeners() {
        if (authState.loginButton && !authState.loginButton.dataset.boundAuth) {
            authState.loginButton.dataset.boundAuth = "true";
            authState.loginButton.addEventListener("click", () => {
                openAuthModal("login");
            });
        }

        if (authState.avatarButton && !authState.avatarButton.dataset.boundAuth) {
            authState.avatarButton.dataset.boundAuth = "true";
            authState.avatarButton.addEventListener("click", (event) => {
                event.stopPropagation();
                toggleDropdown();
            });
        }

        if (authState.dropdown && !authState.dropdown.dataset.boundAuth) {
            authState.dropdown.dataset.boundAuth = "true";
            authState.dropdown.addEventListener("click", (event) => {
                const editButton = event.target.closest("[data-auth-edit-profile]");
                const logoutButton = event.target.closest("[data-auth-logout]");

                if (editButton) openProfileModal();
                if (logoutButton) logoutUser();
            });
        }

        if (authState.authModal && !authState.authModal.dataset.boundAuth) {
            authState.authModal.dataset.boundAuth = "true";
            authState.authModal.addEventListener("click", (event) => {
                if (event.target === authState.authModal) closeAuthModal();
            });

            authState.authModal.querySelectorAll("[data-auth-tab]").forEach((button) => {
                button.addEventListener("click", () => setActiveTab(button.dataset.authTab));
            });

            authState.authModal.querySelector('[data-auth-form="login"]')?.addEventListener("submit", handleLoginSubmit);
            authState.authModal.querySelector('[data-auth-form="signup"]')?.addEventListener("submit", handleSignupSubmit);
            authState.authModal.querySelectorAll("[data-auth-form] input").forEach((input) => {
                input.addEventListener("input", () => {
                    const form = input.closest("form");
                    if (form) setFieldError(form, input.name, "");
                });
            });

            authState.authModal.querySelector("[data-auth-close-modal]")?.addEventListener("click", closeAuthModal);
        }

        if (authState.profileModal && !authState.profileModal.dataset.boundAuth) {
            authState.profileModal.dataset.boundAuth = "true";
            authState.profileModal.addEventListener("click", (event) => {
                if (event.target === authState.profileModal) closeProfileModal();
            });
            authState.profileModal.querySelector("[data-auth-close-profile]")?.addEventListener("click", closeProfileModal);
            authState.profileModal.querySelector("[data-auth-cancel-profile]")?.addEventListener("click", closeProfileModal);
            authState.profileModal.querySelector('[data-auth-form="profile"]')?.addEventListener("submit", handleProfileSubmit);
            authState.profileModal.querySelectorAll("[data-auth-form] input").forEach((input) => {
                input.addEventListener("input", () => {
                    const form = input.closest("form");
                    if (form) setFieldError(form, input.name, "");
                });
            });
        }

        document.addEventListener("click", (event) => {
            if (authState.authShell && !authState.authShell.contains(event.target)) {
                closeDropdown();
            }

            if (authState.authModal && !authState.authModal.hidden && event.target === authState.authModal) {
                closeAuthModal();
            }

            if (authState.profileModal && !authState.profileModal.hidden && event.target === authState.profileModal) {
                closeProfileModal();
            }
        });

        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape") return;

            closeDropdown();
            if (authState.authModal && !authState.authModal.hidden) closeAuthModal();
            if (authState.profileModal && !authState.profileModal.hidden) closeProfileModal();
        });
    }

    function exposeHelpers() {
        window.getCurrentUser = getCurrentUser;
        window.logoutUser = logoutUser;
        window.isLoggedIn = () => authState.isLoggedIn;
        window.openAuthModal = openAuthModal;
    }

    document.addEventListener("DOMContentLoaded", () => {
        syncThemeFromPage();
        if (isAdminPage) {
            return;
        }
        buildNavControls();
        buildAuthModal();
        buildProfileModal();
        readAuthSession();
        renderAuthState();
        attachListeners();
        exposeHelpers();
       
        updateAuthUI();
    });

    window.addEventListener("storage", (event) => {
        if ([AUTH_USER_KEY, CURRENT_USER_KEY, AUTH_SECRET_KEY, THEME_KEY, LEGACY_THEME_KEY].includes(event.key)) {
            syncThemeFromPage();
            readAuthSession();
            renderAuthState();
        }
    });

    
})();