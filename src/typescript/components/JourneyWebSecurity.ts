import { db } from "./FireBaseConfig.js";
// @ts-ignore
import { getDoc, doc, setDoc, Timestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { UserDto } from "./../dto/UserDto.js";

// Definice globálního objektu google (Identity Services)
declare var google: any;

// Rozhraní pro data z Google JWT tokenu
interface GoogleJwtPayload 
{
    sub: string;      // Unikátní ID uživatele
    email: string;
    name: string;
    picture?: string;
    [key: string]: any;
}

export class JourneyWebSecurity {
    
    /**
     * Dekóduje Google JWT token bez knihovny
     */
    static parseJwt(token: string): GoogleJwtPayload 
    {
        const base64Url = token.split('.')[1];

        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');

        const jsonPayload = decodeURIComponent(atob(base64).split('').map((c) => 
        {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));

        return JSON.parse(jsonPayload);
    }

    /**
     * Aktualizuje stav UI podle přihlášení
     */
    static updateSigninStatus(): void 
    {
        const idToken = sessionStorage.getItem('idToken');

        const userRaw = sessionStorage.getItem("user");
        
        // Pokud nemáme data, odhlásíme a končíme
        if (!idToken || !userRaw) 
        {
            JourneyWebSecurity.signOut();

            return;
        }

        try
        {
            const dataAsObject = JSON.parse(userRaw);

            if (!dataAsObject || !dataAsObject.name) 
            {
                console.error("Security Error: Uživatelská data jsou neúplná nebo poškozená.", { dataAsObject });

                JourneyWebSecurity.signOut();

                return;
            }
            
            const userDto = new UserDto(
                dataAsObject.name, 
                dataAsObject.email, 
                dataAsObject.pictureUrl, 
                dataAsObject.createdAt, 
                dataAsObject.roles
            );

            // Tvůj původní check: Reagujeme, jen pokud má uživatel jméno
            const signinButton = document.getElementById('google-login-button');

            if (!signinButton) return;

            // Uložíme jméno pro ostatní části webu
            sessionStorage.setItem('userTitle', userDto.name);

            JourneyWebSecurity.renderUserInterface(signinButton, userDto);
        }
        catch (error) {
            // Zachytíme případ, kdy JSON.parse úplně selže (nevalidní JSON)
            console.error("Security Error: Selhalo parsování uživatelských dat.", error);

            JourneyWebSecurity.signOut();
        }
    }

    /**
     * Callback pro Google login
     */
    static async handleCredentialResponse(response: any): Promise<void> {
        const idToken = response.credential;
        sessionStorage.setItem('idToken', idToken);

        const userObject = JourneyWebSecurity.parseJwt(idToken);

        if (userObject) {
            const userDto = await JourneyWebSecurity.ensureUserAsync(userObject);
            sessionStorage.setItem('user', JSON.stringify(userDto));
            JourneyWebSecurity.updateSigninStatus();
        }
    }

    /**
     * Odhlášení
     */
    static signOut(): void {
        sessionStorage.removeItem('idToken');
        sessionStorage.removeItem('user');
        sessionStorage.removeItem('userTitle');

        JourneyWebSecurity.enableOrDisableAdminSections();

        if (typeof google !== 'undefined') {
            google.accounts.id.disableAutoSelect();
            google.accounts.id.renderButton(
                document.getElementById('google-login-button'),
                { theme: 'outline', size: 'large' }
            );
        }
    }

    /**
     * Skryje/zobrazí admin sekce podle role
     */
    static enableOrDisableAdminSections(): void {
        const idToken = sessionStorage.getItem('idToken');
        const userRaw = sessionStorage.getItem("user");
        const userDto: UserDto | null = userRaw ? JSON.parse(userRaw) : null;

        const isAdmin = idToken && userDto?.roles?.includes("admin");
        const adminSections = document.querySelectorAll(".admin-section");

        adminSections.forEach((item) => {
            const element = item as HTMLElement;
            if (!isAdmin) {
                element.classList.add("hidden");
            } else {
                element.classList.remove("hidden");
            }
        });
    }

    /**
     * Ověří/vytvoří uživatele v DB a vrátí DTO
     */
    static async ensureUserAsync(userObject: GoogleJwtPayload): Promise<UserDto> {
        const userRef = doc(db, "users", userObject.sub);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            const createdAt = new Date();
            const roles = ["reader"];

            await setDoc(userRef, {
                email: userObject.email,
                name: userObject.name,
                picture: userObject.picture ?? null,
                roles: roles,
                createdAt: Timestamp.fromDate(createdAt)
            });

            return new UserDto(userObject.name, userObject.email, userObject.picture ?? "", createdAt, roles);
        } else {
            const userData = userSnap.data();
            // Firestore vrací datum jako Timestamp, musíme ho převést na Date pro DTO
            const createdAt = userData.createdAt instanceof Timestamp 
                ? userData.createdAt.toDate() 
                : new Date(userData.createdAt);

            return new UserDto(
                userData.name, 
                userData.email, 
                userData.picture, 
                createdAt, 
                userData.roles
            );
        }
    }

    private static renderUserInterface(container: HTMLElement, user: UserDto): void 
    {
        const userPhoto = user.pictureUrl
            ? `<img id="user-photo" src="${user.pictureUrl}" alt="Profil" style="width: 32px; height: 32px; border-radius: 20%; margin-right: 10px;">`
            : "";

        const userTitle = user.roles?.includes("admin") ? `${user.name} (admin)` : user.name;

        container.innerHTML = `
            <div style='display: flex; flex-direction: column; align-items: flex-end;'>
                <div style='display: flex; align-items: center; width: 100%; margin-bottom: 10px;'>
                    ${userPhoto}
                    <div>${userTitle}</div>
                </div>
                <button id='logout-button' style='align-self: flex-end;'>Odhlásit se</button>
            </div>
        `;

        document.getElementById('logout-button')?.addEventListener("click", () => JourneyWebSecurity.signOut());

        JourneyWebSecurity.enableOrDisableAdminSections();
    }
}

// Inicializace po načtení DOMu
document.addEventListener("DOMContentLoaded", () => {
    JourneyWebSecurity.enableOrDisableAdminSections();

    if (typeof google !== 'undefined') {
        google.accounts.id.initialize({
            client_id: "956516295528-c2pd3qrkaac71ace0qh7hgqkfm1pljir.apps.googleusercontent.com",
            callback: JourneyWebSecurity.handleCredentialResponse
        });

        const idToken = sessionStorage.getItem("idToken");
        if (idToken) {
            JourneyWebSecurity.updateSigninStatus();
        } else {
            const btn = document.getElementById("google-login-button");
            if (btn) {
                google.accounts.id.renderButton(btn, { theme: "outline", size: "large" });
            }
        }
    }
});