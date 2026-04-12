import { Firebase } from './Firebase.js';
import { ImageGallery } from './ImageGallery.js';
// @ts-ignore
import { JourneyWeb } from './../../../scripts/journey-web.js';
import { ConvertUtil } from './../utils/ConvertUtil.js';

interface JourneyData 
{
    journeyId: string;
    title: string;
    journeyDate: any;
    [key: string]: any;
}

export class SearchField 
{
    private static instance: SearchField | null = null;

    public static readonly MAX_SUGGESTIONS_COUNT = 20;

    private searchInput!: HTMLInputElement;
    private suggestionsList!: HTMLUListElement;
    private selectedIndex: number = -1;
    private data: JourneyData[] = [];

    // 1. Soukromý konstruktor - nikdo zvenčí nemůže udělat "new SearchField()"
    private constructor() {}

    // 2. Statická tovární metoda
    public static async create(): Promise<SearchField> 
    {
        if (SearchField.instance) 
        {
            return SearchField.instance;
        }

        const newInstance = new SearchField();
        
        SearchField.instance = newInstance;

        await newInstance.setup();

        return newInstance;
    }

    private async setup(): Promise<void> 
    {
        // Načteme data z Firebase
        await this.readData();

        // Propojíme se s DOMem
        const input = document.getElementById("search") as HTMLInputElement;

        const list = document.getElementById("suggestions") as HTMLUListElement;

        if (!input || !list) 
        {
            throw new Error("Search komponenty nebyly v DOMu nalezeny.");
        }

        this.searchInput = input;

        this.suggestionsList = list;

        this.addEventListeners();
    }

    private async readData(): Promise<void> 
    {
        try 
        {
            this.data = await Firebase.readDataAsync(
                JourneyWeb.journeysCollectionName, 
                [], 
                [["journeyDate", "desc"]]
            ) as JourneyData[];
        } 
        catch (error) 
        {
            console.error("SearchField data load error:", error);
        }
    }

    private addEventListeners(): void 
    {
        this.searchInput.addEventListener("input", () => 
        {
            const query = this.searchInput.value.toLowerCase();

            this.suggestionsList.innerHTML = "";
            this.suggestionsList.style.display = "none";
            this.selectedIndex = -1;

            if (query.length === 0) return;

            const matches = this.data
                .filter(journey => journey.title.toLowerCase().includes(query))
                .slice(0, SearchField.MAX_SUGGESTIONS_COUNT);

            if (matches.length > 0) {
                this.suggestionsList.style.display = "block";
                matches.forEach(match => this.renderSuggestion(match, query));
            }
        });

        this.searchInput.addEventListener("keydown", (event: KeyboardEvent) => {
            const items = this.suggestionsList.querySelectorAll("li");
            if (items.length === 0) return;

            if (event.key === "ArrowDown") {
                event.preventDefault();
                this.selectedIndex = (this.selectedIndex + 1) % items.length;
                this.updateSelection(items);
            } else if (event.key === "ArrowUp") {
                event.preventDefault();
                this.selectedIndex = (this.selectedIndex - 1 + items.length) % items.length;
                this.updateSelection(items);
            } else if (event.key === "Enter" && this.selectedIndex !== -1) {
                event.preventDefault();
                const selectedId = items[this.selectedIndex].dataset.journeyCardId;
                if (selectedId) this.selectItem(selectedId);
            }
        });

        document.addEventListener("click", (e: MouseEvent) => 
        {
            if (e.target !== this.searchInput) 
            {
                this.suggestionsList.style.display = "none";

                this.searchInput.value = "";
            }
        });
    }

    private renderSuggestion(match: JourneyData, query: string): void 
    {
        const dateFormatted = ConvertUtil.formatFirestoreTimestampForDisplay(match.journeyDate);

        const li = document.createElement("li");

        li.innerHTML = `${this.highlightText(match.title, query)} <small>${dateFormatted}</small>`;

        li.dataset.journeyCardId = match.journeyId;

        li.addEventListener("click", () => this.selectItem(match.journeyId));

        this.suggestionsList.appendChild(li);
    }

    private highlightText(text: string, query: string): string 
    {
        const regex = new RegExp(`(${query})`, "gi");

        return text.replace(regex, `<span class="highlight">$1</span>`);
    }

    private async selectItem(journeyCardId: string): Promise<void> 
    {
        this.searchInput.value = "";

        this.suggestionsList.style.display = "none";

        const journeyCardLabel = document.body.querySelector(`.journey-card[id='${journeyCardId}'] .journey-card-label`) as HTMLElement;

        if (!journeyCardLabel) return;

        const journeyCard = journeyCardLabel.closest(".journey-card") as HTMLElement;

        if (journeyCard) journeyCard.dataset.forceOpen = "true";

        const gallery = new ImageGallery('pictureModal-img', 'pictureModal');

        await JourneyWeb.setJourneyCardContent(journeyCardLabel, gallery);

        JourneyWeb.moveToJourneyCard(journeyCard);
    }

    private updateSelection(items: NodeListOf<HTMLLIElement>): void 
    {
        items.forEach((item, index) => 
        {
            item.style.background = index === this.selectedIndex ? "#ddd" : "white";
        });
    }
}