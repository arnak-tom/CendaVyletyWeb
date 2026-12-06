import { auth, db } from "./FireBaseConfig.js";
// @ts-ignore
import { GoogleAuthProvider, browserSessionPersistence, onAuthStateChanged, setPersistence, signInWithCredential, signOut as firebaseSignOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
// @ts-ignore
import { getDoc, doc, setDoc, Timestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { UserDto } from "./../dto/UserDto.js";

declare var google: any;

interface GoogleCredentialResponse {
    credential: string;
}

interface FirebaseUser {
    uid: string;
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
}

export class JourneyWebSecurity {
    static #currentUserProfile: UserDto | null = null;
    static #initialized = false;

    static initialize(): void {
        if (JourneyWebSecurity.#initialized) {
            return;
        }

        JourneyWebSecurity.#initialized = true;

        onAuthStateChanged(
            auth,
            (user: FirebaseUser | null) => {
                void JourneyWebSecurity.updateSigninStatus(user);
            },
            (error: Error) => {
                console.error("Chyba při ověřování přihlášení Firebase:", error);
                JourneyWebSecurity.#currentUserProfile = null;
                JourneyWebSecurity.enableOrDisableAdminSections();
                JourneyWebSecurity.#showAuthenticationError(
                    "Stav přihlášení se nepodařilo ověřit."
                );
            }
        );

        if (typeof google === "undefined") {
            console.error("Google Identity Services nejsou dostupné.");
            JourneyWebSecurity.#showAuthenticationError(
                "Přihlášení přes Google není momentálně dostupné."
            );
            return;
        }

        google.accounts.id.initialize({
            client_id: "956516295528-c2pd3qrkaac71ace0qh7hgqkfm1pljir.apps.googleusercontent.com",
            callback: JourneyWebSecurity.handleCredentialResponse
        });

        if (!auth.currentUser) {
            JourneyWebSecurity.#renderSignInButton();
        }
    }

    static async handleCredentialResponse(
        response: GoogleCredentialResponse
    ): Promise<void> {
        if (!response?.credential) {
            JourneyWebSecurity.#showAuthenticationError(
                "Google nepředal přihlašovací údaj."
            );
            return;
        }

        try {
            await setPersistence(auth, browserSessionPersistence);
            const credential = GoogleAuthProvider.credential(response.credential);
            await signInWithCredential(auth, credential);
        } catch (error) {
            console.error("Přihlášení přes Firebase Authentication selhalo:", error);
            JourneyWebSecurity.#showAuthenticationError(
                "Přihlášení se nezdařilo. Zkuste to prosím znovu."
            );
        }
    }

    static async signOut(): Promise<void> {
        try {
            await firebaseSignOut(auth);
            if (typeof google !== "undefined") {
                google.accounts.id.disableAutoSelect();
            }
        } catch (error) {
            console.error("Odhlášení z Firebase Authentication selhalo:", error);
            JourneyWebSecurity.#showAuthenticationError(
                "Odhlášení se nezdařilo."
            );
        }
    }

    static isAdmin(): boolean {
        return Boolean(
            auth.currentUser &&
            JourneyWebSecurity.#currentUserProfile?.roles?.includes("admin")
        );
    }

    static enableOrDisableAdminSections(): void {
        const isAdmin = JourneyWebSecurity.isAdmin();

        document.querySelectorAll(".admin-section").forEach((item) => {
            item.classList.toggle("hidden", !isAdmin);
        });
    }

    static async updateSigninStatus(user: FirebaseUser | null): Promise<void> {
        const signinContainer = document.getElementById("google-login-button");
        JourneyWebSecurity.#currentUserProfile = null;
        JourneyWebSecurity.enableOrDisableAdminSections();

        if (!user) {
            if (signinContainer) {
                JourneyWebSecurity.#renderSignInButton();
            }
            return;
        }

        if (signinContainer) {
            signinContainer.textContent = "Načítám profil…";
        }

        try {
            const userProfile = await JourneyWebSecurity.ensureUserAsync(user);

            if (auth.currentUser?.uid !== user.uid) {
                return;
            }

            JourneyWebSecurity.#currentUserProfile = userProfile;

            if (signinContainer) {
                JourneyWebSecurity.#renderUserInterface(signinContainer, userProfile);
            }

            JourneyWebSecurity.enableOrDisableAdminSections();
        } catch (error) {
            console.error("Nepodařilo se načíst profil uživatele:", error);

            if (auth.currentUser?.uid === user.uid) {
                JourneyWebSecurity.#currentUserProfile = null;
                JourneyWebSecurity.enableOrDisableAdminSections();

                if (signinContainer) {
                    signinContainer.textContent =
                        "Přihlášení proběhlo, ale profil nelze načíst.";
                }
            }
        }
    }

    static async ensureUserAsync(firebaseUser: FirebaseUser): Promise<UserDto> {
        const userRef = doc(db, "users", firebaseUser.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            const createdAt = new Date();
            const roles = ["reader"];

            await setDoc(userRef, {
                email: firebaseUser.email ?? "",
                name: firebaseUser.displayName ?? firebaseUser.email ?? "Uživatel",
                picture: firebaseUser.photoURL,
                roles,
                createdAt: Timestamp.fromDate(createdAt)
            });

            return new UserDto(
                firebaseUser.displayName ?? firebaseUser.email ?? "Uživatel",
                firebaseUser.email ?? "",
                firebaseUser.photoURL ?? "",
                createdAt,
                roles
            );
        }

        const userData = userSnap.data();

        if (
            !Array.isArray(userData.roles) ||
            !userData.roles.every((role: unknown) => typeof role === "string")
        ) {
            throw new Error("Uživatelský profil obsahuje neplatné role.");
        }

        const createdAt = userData.createdAt instanceof Timestamp
            ? userData.createdAt.toDate()
            : new Date(userData.createdAt);

        return new UserDto(
            typeof userData.name === "string"
                ? userData.name
                : firebaseUser.displayName ?? firebaseUser.email ?? "Uživatel",
            typeof userData.email === "string"
                ? userData.email
                : firebaseUser.email ?? "",
            typeof userData.picture === "string"
                ? userData.picture
                : firebaseUser.photoURL ?? "",
            createdAt,
            userData.roles
        );
    }

    static #renderUserInterface(container: HTMLElement, user: UserDto): void {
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
        title.textContent = JourneyWebSecurity.isAdmin()
            ? `${user.name} (admin)`
            : user.name;
        identity.appendChild(title);
        wrapper.appendChild(identity);

        const logoutButton = document.createElement("button");
        logoutButton.id = "logout-button";
        logoutButton.textContent = "Odhlásit se";
        logoutButton.style.alignSelf = "flex-end";
        logoutButton.addEventListener("click", () => {
            void JourneyWebSecurity.signOut();
        });
        wrapper.appendChild(logoutButton);

        container.replaceChildren(wrapper);
    }

    static #renderSignInButton(): void {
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
    }

    static #showAuthenticationError(message: string): void {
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
    }
}

const initializeJourneyWebSecurity = (): void => {
    JourneyWebSecurity.initialize();
};

if (document.readyState === "complete") {
    initializeJourneyWebSecurity();
} else {
    window.addEventListener("load", initializeJourneyWebSecurity, { once: true });
}
