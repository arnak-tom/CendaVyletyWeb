var __classPrivateFieldGet = (this && this.__classPrivateFieldGet) || function (receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
};
var __classPrivateFieldSet = (this && this.__classPrivateFieldSet) || function (receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return (kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value)), value;
};
var _a, _JourneyWebSecurity_currentUserProfile, _JourneyWebSecurity_initialized, _JourneyWebSecurity_renderUserInterface, _JourneyWebSecurity_renderSignInButton, _JourneyWebSecurity_showAuthenticationError;
import { auth, db } from "./FireBaseConfig.js";
// @ts-ignore
import { GoogleAuthProvider, browserSessionPersistence, onAuthStateChanged, setPersistence, signInWithCredential, signOut as firebaseSignOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
// @ts-ignore
import { getDoc, doc, setDoc, Timestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { UserDto } from "./../dto/UserDto.js";
export class JourneyWebSecurity {
    static initialize() {
        if (__classPrivateFieldGet(_a, _a, "f", _JourneyWebSecurity_initialized)) {
            return;
        }
        __classPrivateFieldSet(_a, _a, true, "f", _JourneyWebSecurity_initialized);
        onAuthStateChanged(auth, (user) => {
            void _a.updateSigninStatus(user);
        }, (error) => {
            console.error("Chyba při ověřování přihlášení Firebase:", error);
            __classPrivateFieldSet(_a, _a, null, "f", _JourneyWebSecurity_currentUserProfile);
            _a.enableOrDisableAdminSections();
            __classPrivateFieldGet(_a, _a, "m", _JourneyWebSecurity_showAuthenticationError).call(_a, "Stav přihlášení se nepodařilo ověřit.");
        });
        if (typeof google === "undefined") {
            console.error("Google Identity Services nejsou dostupné.");
            __classPrivateFieldGet(_a, _a, "m", _JourneyWebSecurity_showAuthenticationError).call(_a, "Přihlášení přes Google není momentálně dostupné.");
            return;
        }
        google.accounts.id.initialize({
            client_id: "164318039168-nkudruashmi22edluig5fega4vgv1396.apps.googleusercontent.com",
            callback: _a.handleCredentialResponse
        });
        if (!auth.currentUser) {
            __classPrivateFieldGet(_a, _a, "m", _JourneyWebSecurity_renderSignInButton).call(_a);
        }
    }
    static async handleCredentialResponse(response) {
        if (!(response === null || response === void 0 ? void 0 : response.credential)) {
            __classPrivateFieldGet(_a, _a, "m", _JourneyWebSecurity_showAuthenticationError).call(_a, "Google nepředal přihlašovací údaj.");
            return;
        }
        try {
            await setPersistence(auth, browserSessionPersistence);
            const credential = GoogleAuthProvider.credential(response.credential);
            await signInWithCredential(auth, credential);
        }
        catch (error) {
            console.error("Přihlášení přes Firebase Authentication selhalo:", error);
            __classPrivateFieldGet(_a, _a, "m", _JourneyWebSecurity_showAuthenticationError).call(_a, "Přihlášení se nezdařilo. Zkuste to prosím znovu.");
        }
    }
    static async signOut() {
        try {
            await firebaseSignOut(auth);
            if (typeof google !== "undefined") {
                google.accounts.id.disableAutoSelect();
            }
        }
        catch (error) {
            console.error("Odhlášení z Firebase Authentication selhalo:", error);
            __classPrivateFieldGet(_a, _a, "m", _JourneyWebSecurity_showAuthenticationError).call(_a, "Odhlášení se nezdařilo.");
        }
    }
    static isAdmin() {
        var _b, _c;
        return Boolean(auth.currentUser &&
            ((_c = (_b = __classPrivateFieldGet(_a, _a, "f", _JourneyWebSecurity_currentUserProfile)) === null || _b === void 0 ? void 0 : _b.roles) === null || _c === void 0 ? void 0 : _c.includes("admin")));
    }
    static enableOrDisableAdminSections() {
        const isAdmin = _a.isAdmin();
        document.querySelectorAll(".admin-section").forEach((item) => {
            item.classList.toggle("hidden", !isAdmin);
        });
    }
    static async updateSigninStatus(user) {
        var _b, _c;
        const signinContainer = document.getElementById("google-login-button");
        __classPrivateFieldSet(_a, _a, null, "f", _JourneyWebSecurity_currentUserProfile);
        _a.enableOrDisableAdminSections();
        if (!user) {
            if (signinContainer) {
                __classPrivateFieldGet(_a, _a, "m", _JourneyWebSecurity_renderSignInButton).call(_a);
            }
            return;
        }
        if (signinContainer) {
            signinContainer.textContent = "Načítám profil…";
        }
        try {
            const userProfile = await _a.ensureUserAsync(user);
            if (((_b = auth.currentUser) === null || _b === void 0 ? void 0 : _b.uid) !== user.uid) {
                return;
            }
            __classPrivateFieldSet(_a, _a, userProfile, "f", _JourneyWebSecurity_currentUserProfile);
            if (signinContainer) {
                __classPrivateFieldGet(_a, _a, "m", _JourneyWebSecurity_renderUserInterface).call(_a, signinContainer, userProfile);
            }
            _a.enableOrDisableAdminSections();
        }
        catch (error) {
            console.error("Nepodařilo se načíst profil uživatele:", error);
            if (((_c = auth.currentUser) === null || _c === void 0 ? void 0 : _c.uid) === user.uid) {
                __classPrivateFieldSet(_a, _a, null, "f", _JourneyWebSecurity_currentUserProfile);
                _a.enableOrDisableAdminSections();
                if (signinContainer) {
                    signinContainer.textContent =
                        "Přihlášení proběhlo, ale profil nelze načíst.";
                }
            }
        }
    }
    static async ensureUserAsync(firebaseUser) {
        var _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m;
        const userRef = doc(db, "users", firebaseUser.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
            const createdAt = new Date();
            const roles = ["reader"];
            await setDoc(userRef, {
                email: (_b = firebaseUser.email) !== null && _b !== void 0 ? _b : "",
                name: (_d = (_c = firebaseUser.displayName) !== null && _c !== void 0 ? _c : firebaseUser.email) !== null && _d !== void 0 ? _d : "Uživatel",
                picture: firebaseUser.photoURL,
                roles,
                createdAt: Timestamp.fromDate(createdAt)
            });
            return new UserDto((_f = (_e = firebaseUser.displayName) !== null && _e !== void 0 ? _e : firebaseUser.email) !== null && _f !== void 0 ? _f : "Uživatel", (_g = firebaseUser.email) !== null && _g !== void 0 ? _g : "", (_h = firebaseUser.photoURL) !== null && _h !== void 0 ? _h : "", createdAt, roles);
        }
        const userData = userSnap.data();
        if (!Array.isArray(userData.roles) ||
            !userData.roles.every((role) => typeof role === "string")) {
            throw new Error("Uživatelský profil obsahuje neplatné role.");
        }
        const createdAt = userData.createdAt instanceof Timestamp
            ? userData.createdAt.toDate()
            : new Date(userData.createdAt);
        return new UserDto(typeof userData.name === "string"
            ? userData.name
            : (_k = (_j = firebaseUser.displayName) !== null && _j !== void 0 ? _j : firebaseUser.email) !== null && _k !== void 0 ? _k : "Uživatel", typeof userData.email === "string"
            ? userData.email
            : (_l = firebaseUser.email) !== null && _l !== void 0 ? _l : "", typeof userData.picture === "string"
            ? userData.picture
            : (_m = firebaseUser.photoURL) !== null && _m !== void 0 ? _m : "", createdAt, userData.roles);
    }
}
_a = JourneyWebSecurity, _JourneyWebSecurity_renderUserInterface = function _JourneyWebSecurity_renderUserInterface(container, user) {
    const wrapper = document.createElement("div");
    wrapper.style.display = "flex";
    wrapper.style.flexDirection = "column";
    wrapper.style.alignItems = "flex-end";
    const identity = document.createElement("div");
    identity.style.display = "flex";
    identity.style.alignItems = "center";
    identity.style.width = "100%";
    identity.style.marginBottom = "10px";
    if (user.pictureUrl) {
        const photo = document.createElement("img");
        photo.id = "user-photo";
        photo.src = user.pictureUrl;
        photo.alt = "Profil";
        photo.width = 32;
        photo.height = 32;
        photo.style.borderRadius = "20%";
        photo.style.marginRight = "10px";
        identity.appendChild(photo);
    }
    const title = document.createElement("div");
    title.textContent = _a.isAdmin()
        ? `${user.name} (admin)`
        : user.name;
    identity.appendChild(title);
    wrapper.appendChild(identity);
    const logoutButton = document.createElement("button");
    logoutButton.id = "logout-button";
    logoutButton.textContent = "Odhlásit se";
    logoutButton.style.alignSelf = "flex-end";
    logoutButton.addEventListener("click", () => {
        void _a.signOut();
    });
    wrapper.appendChild(logoutButton);
    container.replaceChildren(wrapper);
}, _JourneyWebSecurity_renderSignInButton = function _JourneyWebSecurity_renderSignInButton() {
    const container = document.getElementById("google-login-button");
    if (!container) {
        return;
    }
    container.replaceChildren();
    if (typeof google === "undefined") {
        container.textContent = "Přihlášení přes Google není dostupné.";
        return;
    }
    google.accounts.id.renderButton(container, {
        theme: "outline",
        size: "large"
    });
}, _JourneyWebSecurity_showAuthenticationError = function _JourneyWebSecurity_showAuthenticationError(message) {
    const container = document.getElementById("google-login-button");
    if (!container) {
        return;
    }
    const errorMessage = document.createElement("p");
    errorMessage.textContent = message;
    container.replaceChildren(errorMessage);
    if (typeof google !== "undefined" && !auth.currentUser) {
        google.accounts.id.renderButton(container, {
            theme: "outline",
            size: "large"
        });
    }
};
_JourneyWebSecurity_currentUserProfile = { value: null };
_JourneyWebSecurity_initialized = { value: false };
const initializeJourneyWebSecurity = () => {
    JourneyWebSecurity.initialize();
};
if (document.readyState === "complete") {
    initializeJourneyWebSecurity();
}
else {
    window.addEventListener("load", initializeJourneyWebSecurity, { once: true });
}
