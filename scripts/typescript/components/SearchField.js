import { Firebase } from './Firebase.js';
import { ImageGallery } from './ImageGallery.js';
// @ts-ignore
import { JourneyWeb } from './../../../scripts/journey-web.js';
import { ConvertUtil } from './../utils/ConvertUtil.js';
export class SearchField {
    // 1. Soukromý konstruktor - nikdo zvenčí nemůže udělat "new SearchField()"
    constructor() {
        this.selectedIndex = -1;
        this.data = [];
    }
    // 2. Statická tovární metoda
    static async create() {
        if (SearchField.instance) {
            await SearchField.instance.setup();
            return SearchField.instance;
        }
        const newInstance = new SearchField();
        SearchField.instance = newInstance;
        await newInstance.setup();
        return newInstance;
    }
    async setup() {
        // Načteme data z Firebase
        await this.readData();
        // Propojíme se s DOMem
        const input = document.getElementById("search");
        const list = document.getElementById("suggestions");
        if (!input || !list) {
            throw new Error("Search komponenty nebyly v DOMu nalezeny.");
        }
        this.searchInput = input;
        this.suggestionsList = list;
        this.addEventListeners();
    }
    async readData() {
        try {
            this.data = await Firebase.readDataAsync(JourneyWeb.journeysCollectionName, [], [["journeyDate", "desc"]]);
        }
        catch (error) {
            console.error("SearchField data load error:", error);
        }
    }
    addEventListeners() {
        this.searchInput.addEventListener("input", () => {
            const query = this.searchInput.value.toLowerCase();
            this.suggestionsList.innerHTML = "";
            this.suggestionsList.style.display = "none";
            this.selectedIndex = -1;
            if (query.length === 0)
                return;
            const matches = this.data
                .filter(journey => {
                var _a;
                return journey.title.toLowerCase().includes(query) ||
                    ((_a = journey.routePoints) === null || _a === void 0 ? void 0 : _a.some(point => point.toLowerCase().includes(query)));
            })
                .map(journey => {
                var _a;
                return ({
                    journey,
                    matchTypes: {
                        title: journey.title.toLowerCase().includes(query),
                        routePoints: ((_a = journey.routePoints) === null || _a === void 0 ? void 0 : _a.some(point => point.toLowerCase().includes(query))) || false
                    }
                });
            })
                .slice(0, SearchField.MAX_SUGGESTIONS_COUNT);
            if (matches.length > 0) {
                this.suggestionsList.style.display = "block";
                matches.forEach(result => this.renderSuggestion(result, query));
            }
        });
        this.searchInput.addEventListener("keydown", (event) => {
            const items = this.suggestionsList.querySelectorAll("li");
            if (items.length === 0)
                return;
            if (event.key === "ArrowDown") {
                event.preventDefault();
                this.selectedIndex = (this.selectedIndex + 1) % items.length;
                this.updateSelection(items);
            }
            else if (event.key === "ArrowUp") {
                event.preventDefault();
                this.selectedIndex = (this.selectedIndex - 1 + items.length) % items.length;
                this.updateSelection(items);
            }
            else if (event.key === "Enter" && this.selectedIndex !== -1) {
                event.preventDefault();
                const selectedId = items[this.selectedIndex].dataset.journeyCardId;
                if (selectedId)
                    this.selectItem(selectedId);
            }
        });
        document.addEventListener("click", (e) => {
            if (e.target !== this.searchInput) {
                this.suggestionsList.style.display = "none";
                this.searchInput.value = "";
            }
        });
    }
    renderSuggestion(result, query) {
        var _a;
        const { journey, matchTypes } = result;
        const dateFormatted = ConvertUtil.formatFirestoreTimestampForDisplay(journey.journeyDate);
        let html = `${this.highlightText(journey.title, query)} <small>${dateFormatted}</small>`;
        if (matchTypes.routePoints) {
            // Najdi všechny body trasy, které obsahují query
            const matchingPoints = (_a = journey.routePoints) === null || _a === void 0 ? void 0 : _a.filter(point => point.toLowerCase().includes(query));
            if (matchingPoints && matchingPoints.length > 0) {
                matchingPoints.forEach(point => {
                    html += `<br><small class="route-match">📍 ${this.highlightText(point, query)}</small>`;
                });
            }
        }
        const li = document.createElement("li");
        li.innerHTML = html;
        li.dataset.journeyCardId = journey.journeyId;
        li.addEventListener("click", () => this.selectItem(journey.journeyId));
        this.suggestionsList.appendChild(li);
    }
    highlightText(text, query) {
        const regex = new RegExp(`(${query})`, "gi");
        return text.replace(regex, `<span class="highlight">$1</span>`);
    }
    async selectItem(journeyCardId) {
        this.searchInput.value = "";
        this.suggestionsList.style.display = "none";
        const journeyCardLabel = document.body.querySelector(`.journey-card[id='${journeyCardId}'] .journey-card-label`);
        if (!journeyCardLabel)
            return;
        const journeyCard = journeyCardLabel.closest(".journey-card");
        if (journeyCard)
            journeyCard.dataset.forceOpen = "true";
        const gallery = new ImageGallery('pictureModal-img', 'pictureModal');
        await JourneyWeb.setJourneyCardContent(journeyCardLabel, gallery);
        JourneyWeb.moveToJourneyCard(journeyCard);
    }
    updateSelection(items) {
        items.forEach((item, index) => {
            item.style.background = index === this.selectedIndex ? "#ddd" : "white";
        });
    }
}
SearchField.instance = null;
SearchField.MAX_SUGGESTIONS_COUNT = 20;
