import { ConvertUtil } from '../utils/ConvertUtil.js';
import { ImageGallery } from './ImageGallery.js';
import { JourneyDto } from '../dto/JourneyDto.js';

// Definice callback funkcí místo přímého importu JourneyWeb
interface NavigationCallbacks {
    setJourneyCardContent: (journeyLabelElement: HTMLElement, imageGallery: ImageGallery) => Promise<void>;
    moveToJourneyCard: (journeyCard: HTMLElement) => void;
}

// Definice struktury Firebase Timestampu
interface FirestoreTimestamp {
    seconds: number;
    nanoseconds: number;
}

// Rozšíření JourneyDto pro data z Firebase
type JourneyFromFirebase = Omit<JourneyDto, 'journeyDate'> & {
    journeyDate: FirestoreTimestamp;
    docId: string;
};

export class Navigation
{
    static #instance: Navigation | null = null;

    constructor()
    {
        if (Navigation.#instance)
        {
            return Navigation.#instance;
        }

        Navigation.#instance = this;
    }

    buildNavigation(journeysData: JourneyFromFirebase[], callbacks: NavigationCallbacks): void
    {
        const ulElement = document.querySelector("#leftNavigation ul") as HTMLUListElement;

        ulElement.replaceChildren();

        const yearsSet = this.#getUniqueYearsSet(journeysData);

        const yearsDesc = [...yearsSet].sort((a, b) => b - a);

        yearsDesc.forEach(y =>
        {
            const journeyListElement = this.#addYearNode(ulElement, y);

            const journeysOfYear = journeysData.filter(j => j.year === y);

            this.#addYearJourneyNodes(journeysOfYear, journeyListElement, callbacks);
        });

        this.#addNavToggleEventListener();
    }

    #addYearJourneyNodes(journeysOfYear: JourneyFromFirebase[], journeyListElement: HTMLUListElement, callbacks: NavigationCallbacks): void
    {
        const journeysOfYearSorted = journeysOfYear.sort((a, b) =>
        {
            return b.journeyDate.seconds - a.journeyDate.seconds;
        });

        journeysOfYearSorted.forEach(journey =>
        {
            const newListItem = document.createElement("li");

            newListItem.innerHTML = `<div>${journey.title}</div><div class='journey-date'>${ConvertUtil.formatFirestoreTimestampForDisplay(journey.journeyDate)}</div>`;

            journeyListElement.appendChild(newListItem);

            newListItem.addEventListener('click', async (e) =>
            {
                const leftNavToggle = document.body.querySelector(".main-nav-toggle .material-symbols-outlined") as HTMLElement;

                if (leftNavToggle)
                {
                    if (window.innerWidth <= 768)
                    {
                        leftNavToggle.click();
                    }
                }

                const journeyCard = document.querySelector(`.journey-card[data-doc-id="${journey.docId}"]`) as HTMLElement | null;

                if (!journeyCard)
                {
                    console.warn(`Journey card not found for docId=${journey.docId}`);
                    return;
                }

                journeyCard.dataset.forceOpen = "true";

                const journeyLabelElement = journeyCard.querySelector('.journey-card-label') as HTMLElement;

                await callbacks.setJourneyCardContent(journeyLabelElement, new ImageGallery('pictureModal-img', 'pictureModal'));

                callbacks.moveToJourneyCard(journeyCard);
            });
        });
    }

    #addYearNode(ulElement: HTMLUListElement, year: number): HTMLUListElement
    {
        const newListItem = document.createElement("li");

        const yearSpan = document.createElement("span");

        const journeyList = document.createElement("ul");

        journeyList.className = "journeys-list";

        yearSpan.className = "year";

        yearSpan.textContent = year.toString();

        newListItem.appendChild(yearSpan);

        newListItem.appendChild(journeyList);

        ulElement.appendChild(newListItem);

        return journeyList;
    }

    #addNavToggleEventListener(): void
    {
        // Zavření/ otevření menu
        document.querySelector(".main-nav-toggle .material-symbols-outlined")!.addEventListener("click", () =>
        {
           const leftNavigation = document.querySelector("#leftNavigation") as HTMLElement;

           leftNavigation.classList.toggle("closed");

           leftNavigation.querySelector(".main-navigation-list")!.classList.toggle("hidden");

           document.querySelector("#search")!.classList.toggle("hidden");

           document.querySelector("main")!.classList.toggle("wide");

           const toggleIcon = document.querySelector("#leftNavigation .main-nav-toggle .material-symbols-outlined") as HTMLElement;
           toggleIcon.textContent = leftNavigation.classList.contains("closed")
              ? "arrow_menu_open"
              : "arrow_menu_close";
        });
    }

    #getUniqueYearsSet(journeysData: JourneyFromFirebase[]): Set<number>
    {
        const allYears = journeysData.map(j => j.year);

        const yearsSet = new Set(allYears);

        return yearsSet;
    }
}