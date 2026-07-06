// @ts-check

import { Firebase } from './typescript/components/Firebase.js';
import { ConvertUtil } from './typescript/utils/ConvertUtil.js';
import { ImageGallery } from './typescript/components/ImageGallery.js';
import { Navigation }   from './typescript/components/Navigation.js';
import { SearchField } from './typescript/components/SearchField.js';
import { Administration } from "./administration.js";
import { JourneyWebSecurity } from "./typescript/components/JourneyWebSecurity.js";

/**
 * @typedef {Object} Journey
 * @property {string} title
 * @property {number} year
 * @property {string} [photoGalleryThumbnailUrl]
 * @property {Array<any>} [photoGalleryItems]
 * @property {Array<string>} [journeyMembers]
 * @property {number} [routeLength]
 * @property {number} [metersClimbed]
 * @property {number} [altitudeLowest]
 * @property {number} [altitudeHighest]
 * @property {string} [journeyRouteUrl]
 * @property {string} [journeyRouteThumbnailUrl]
 * @property {string} [restaurantsHtml]
 * @property {string} [storyHtml]
 */

export class JourneyWeb
{
    static journeysCollectionName = "journeys";

    static #journeyCardTemplate = document.getElementById("journey-card-template");

    /** @type {{ [key: string]: string }} */
    static #viewsCache = {};

    static async showCardsViewAsync()
    {
        const loaderElement = document.getElementById("loader");

        loaderElement && (loaderElement.style.display = "flex");

        await JourneyWeb.#loadViewAsync("/src/views/journeys-cards-view.html");

        /** @type {[string, string, any][]} */
        const whereConditions = [];

        /** @type {[string, "asc" | "desc"][]} */
        const orderByConditions = [["journeyDate", "desc"]];
  
        const journeysData = await Firebase.readDataAsync(JourneyWeb.journeysCollectionName, whereConditions, orderByConditions);

        journeysData.forEach(journey => 
        {
            if (JourneyWeb.#journeyCardTemplate == null)
            {
                throw new Error("Nebyla nalezena šablona pro kartu výletu.");
            }

            // @ts-ignore
            const journeyCard = JourneyWeb.#journeyCardTemplate.content.cloneNode(true).firstElementChild;

            journeyCard.id = journey.journeyId;

            journeyCard.dataset.year = journey.year;

            journeyCard.dataset.docId = journey.docId;

            const journeyCardLabel = journeyCard.querySelector(".journey-card-label");

            const journeyDateFormatted = ConvertUtil.formatFirestoreTimestampForDisplay(journey.journeyDate);

            journeyCardLabel.querySelector("span").textContent = `${journey.title} ${journeyDateFormatted}`;

            const statusDiv = journeyCard.querySelector(".journey-card-status");

            if (journey.status)
            {
                statusDiv.classList.add(journey.status);
            }
            else
            {
                statusDiv.classList.add('todo');
            }

            journeyCardLabel.addEventListener('click', /** @param {MouseEvent} e */ (e) => 
            {
                const target = /** @type {HTMLElement} */ (e.currentTarget);

                JourneyWeb.setJourneyCardContent(target, new ImageGallery('pictureModal-img', 'pictureModal'));
            });

            const mainElement = document.querySelector("main");
    
            mainElement && (mainElement.appendChild(journeyCard));
        });

        const navigation = new Navigation();

        navigation.buildNavigation(journeysData, {
            setJourneyCardContent: JourneyWeb.setJourneyCardContent,
            moveToJourneyCard: JourneyWeb.moveToJourneyCard
        });

        const searchField = await SearchField.create();

        const firstJourneyCardLabel = document.body.querySelector(".journey-card-label");

        if (firstJourneyCardLabel)
        {
            // @ts-ignore
            firstJourneyCardLabel.click();
        }

        JourneyWeb.#setLeftNavigationInitialState();

        window.scrollTo(0, 0);

        loaderElement && (loaderElement.style.display = "none");
    }

    static async showFormViewAsync(docId = null)
    {
        const loaderElement = document.getElementById("loader");

        loaderElement && (loaderElement.style.display = "flex");

        await JourneyWeb.#loadViewAsync("/src/views/journeys-form-view.html");

        const administration = new Administration();

        JourneyWebSecurity.enableOrDisableAdminSections();

        administration.addEventListeners();

        if (docId) {
            await administration.populateForm(docId);
        }

        window.scrollTo(0, 0);

        loaderElement && (loaderElement.style.display = "none");
    }

    static async showTableViewAsync()
    {
        const loaderElement = document.getElementById("loader");

        loaderElement && (loaderElement.style.display = "flex");

        await JourneyWeb.#loadViewAsync("/src/views/journeys-table-view.html");

        const administration = new Administration();

        const journeysTable = document.getElementById("journeys-table");

        if (!journeysTable)
        {
            throw new Error('Nebyla nalezena tabulka pro výlety.');
        }

        const currentYear = new Date().getFullYear();

        // @ts-ignore
        journeysTable.dataset.year = currentYear;

        const currentYearSwitcherDiv = document.querySelector(`#journeys-table-years-switch .switch-item[data-year='${currentYear}']`);

        if (currentYearSwitcherDiv)
        {
            currentYearSwitcherDiv.classList.add("current");
        }

        await administration.loadJourneysTableDataAsync();

        JourneyWebSecurity.enableOrDisableAdminSections();

        administration.addEventListeners();

        window.scrollTo(0, 0);

        loaderElement && (loaderElement.style.display = "none");
    }

    /**
     * @param {string} viewFileUrl
     */
    static async #loadViewAsync(viewFileUrl) 
    {
        let viewCode = JourneyWeb.#viewsCache[viewFileUrl];

        if (!viewCode) 
        {
            const fetched = await JourneyWeb.#fetchText(viewFileUrl);

            if (!fetched)
            {
                throw new Error("Nepodařilo se načíst view.");
            }

            JourneyWeb.#viewsCache[viewFileUrl] = fetched;
            
            viewCode = fetched;
        } 

        const viewContentElement = document.getElementById("view-content");

        if (!viewContentElement)
        {
            throw new Error('Nebyl nalezen element pro obsah pohledu.');
        }

        viewContentElement.innerHTML = viewCode;
    }

    /**
     * @param {HTMLElement | null} labelElement
     * @param {ImageGallery} imageGallery
     */
    static async setJourneyCardContent(labelElement, imageGallery)
    {
        if (labelElement) 
        {
            const journeyCard = /** @type {HTMLElement | null} */ (labelElement.closest(".journey-card"));

            if (!journeyCard)
            {
                return;
            }

            if (journeyCard.dataset.isLoaded !== "1")
            {
                const docId = journeyCard.dataset.docId;

                if (!docId)
                {
                    throw new Error("Chybí docId u journeyCard.");
                }

                const journey = await Firebase.readDocumentByIdAsync("journeys", docId);

                if (journey)
                {
                    const journeyMembersElement = journeyCard.querySelector('.journey-attribute-members .value');

                    if (journeyMembersElement && journey.journeyMembers && journey.journeyMembers.length > 0)
                    {
                        journeyMembersElement.textContent = journey.journeyMembers.join(", ");
                    }

                    const routeLengthElement = journeyCard.querySelector('.journey-attribute-route-length .value');

                    if (journey.routeLength && routeLengthElement)
                    {
                        routeLengthElement.textContent = journey.routeLength;
                    }

                    const metersClimbedElement = journeyCard.querySelector('.journey-attribute-meters-climbed .value');

                    if (journey.metersClimbed && metersClimbedElement)
                    {
                        metersClimbedElement.textContent = journey.metersClimbed;
                    }

                    const altitudeLowestElement = journeyCard.querySelector('.journey-attribute-altitude-lowest .value');

                    if (journey.altitudeLowest && altitudeLowestElement)
                    {
                        altitudeLowestElement.textContent = journey.altitudeLowest;
                    }

                    const altitudeHighestElement = journeyCard.querySelector('.journey-attribute-altitude-highest .value');

                    if (journey.altitudeHighest && altitudeHighestElement)
                    {
                        altitudeHighestElement.textContent = journey.altitudeHighest;
                    }

                    JourneyWeb.#setImagesGalleryItemsToCard(journeyCard, journey);

                    JourneyWeb.#setRouteLinkToCard(journeyCard, journey);

                    const journeyRoutePointsElement = journeyCard.querySelector('.journey-attribute-route-points .value');

                    if (journeyRoutePointsElement && journey.routePoints && journey.routePoints.length > 0)
                    {
                        journeyRoutePointsElement.textContent = journey.routePoints.join(" > ");
                    }

                    const restaurantsElement = journeyCard.querySelector('.journey-attribute-restaurants .value');

                    if (journey.restaurantsHtml && restaurantsElement)
                    {
                        restaurantsElement.innerHTML = journey.restaurantsHtml;
                    }

                    const storyElement = journeyCard.querySelector('.journey-attribute-story .value');

                    if (journey.storyHtml && storyElement)
                    {
                        storyElement.innerHTML = journey.storyHtml;
                    }
                }

                journeyCard.dataset.isLoaded = "1";
            }

            const journeyCardContentCurrent = journeyCard.querySelector(".journey-card-content");

            if (!journeyCardContentCurrent)
            {
                return;
            }

            const wasCurrentHidden = journeyCardContentCurrent.classList.contains("hidden");

            const journeyCardContentActiveAll = document.querySelectorAll(".journey-card-content:not(.hidden)");

            journeyCardContentActiveAll.forEach(c => c.classList.add("hidden"));

            if (wasCurrentHidden)
            {
                journeyCardContentCurrent.classList.remove("hidden");

                JourneyWeb.moveToJourneyCard(journeyCard);
            }
        }
    }

    /**
     * @param {string} url
     */
    static async #fetchText(url) 
    {
        try 
        {
            const response = await fetch(url);
    
            // Ověříme, zda je odpověď v pořádku (status 200-299)
            if (!response.ok) 
            {
                throw new Error(`Chyba HTTP: ${response.status} ${response.statusText}`);
            }
    
            const data = await response.text();

            return data;
        } 
        catch (error) 
        {
            if (error instanceof Error)
            {
                console.error("Chyba při načítání:", error.message);
            }
            else
            {
                console.error("Neznámá chyba:", error);
            }

            return null;
        }
    }

    // static async #fetchJson(url) 
    // {
    //     try 
    //     {
    //         const response = await fetch(url);
    
    //         // Ověříme, zda je odpověď v pořádku (status 200-299)
    //         if (!response.ok) 
    //         {
    //             throw new Error(`Chyba HTTP: ${response.status} ${response.statusText}`);
    //         }
    
    //         const data = await response.json();

    //         return data;
    //     } 
    //     catch (error) 
    //     {
    //         console.error("Chyba při načítání:", error.message);

    //         return null;
    //     }
    // }

    /**
     * Posune okno k dané kartě výletu
     * @param {HTMLElement} journeyCard
     */
    static moveToJourneyCard(journeyCard)
    {
        const elementPosition = journeyCard.getBoundingClientRect().top + window.scrollY;

        const offset = 150; // Požadovaná vzdálenost od vrchu

        window.scrollTo({
                            top: elementPosition - offset,
                            behavior: "smooth" // Plynulé scrollování
                        });
    }

    static #setLeftNavigationInitialState()
    {
        const leftNavToggle = document.body.querySelector(".main-nav-toggle .material-symbols-outlined");

        if (leftNavToggle)
        {
            if (window.innerWidth <= 768) 
            {
                // @ts-ignore
                leftNavToggle.click();
            }
        }
    }

    /**
     * Posune okno k dané kartě výletu
     * @param {HTMLElement} journeyCard
     * @param {Journey} journey
     */
    static #setImagesGalleryItemsToCard(journeyCard, journey)
    {
        const journeyThumbnailImgElement = journeyCard.querySelector('.journey-card-images img.journey-thumbnail');

        if (journey.photoGalleryThumbnailUrl && journeyThumbnailImgElement instanceof HTMLImageElement)
        {
            journeyThumbnailImgElement.src = journey.photoGalleryThumbnailUrl;
            journeyThumbnailImgElement.alt = `${journey.title} ${journey.year}`;

            const imagesCountElement = journeyCard.querySelector(".journey-thumbnail-container .images-count");

            if (imagesCountElement && journey.photoGalleryItems && journey.photoGalleryItems.length > 0)
            {
                imagesCountElement.textContent = journey.photoGalleryItems.length.toString();
            }

            if (journey.photoGalleryItems && journey.photoGalleryItems.length > 0)
            {
                journeyThumbnailImgElement.dataset.images = JSON.stringify(journey.photoGalleryItems);
            }
        }
    }

    /**
     * Posune okno k dané kartě výletu
     * @param {HTMLElement} journeyCard
     * @param {Journey} journey
     */
    static #setRouteLinkToCard(journeyCard, journey)
    {
        const journeyRouteLinkElement = journeyCard.querySelector('.journey-card-images a.journey-route-link');

        if (journeyRouteLinkElement instanceof HTMLAnchorElement && journey.journeyRouteUrl)
        {
            journeyRouteLinkElement.href = journey.journeyRouteUrl;
            journeyRouteLinkElement.classList.remove("hidden");

            const journeyRouteThumbnailElement = journeyCard.querySelector('.journey-card-images a.journey-route-link .journey-route-thumbnail');

            if (journeyRouteThumbnailElement instanceof HTMLImageElement && journey.journeyRouteThumbnailUrl)
            {
                journeyRouteThumbnailElement.src = journey.journeyRouteThumbnailUrl;
            }
        }

    }
}