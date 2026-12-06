import { Firebase } from './Firebase.js';

type WhisperItem = {
    name: string;
};

export class Whisperer
{
    private collectionName: string;

    private searchInput: HTMLInputElement;
    private suggestionsList: HTMLUListElement;
    private selectedList: HTMLUListElement;

    private selectedIndex: number = -1;
    private selectedItems: string[] = [];

    private collectionDocuments: WhisperItem[] = [];

    constructor(collectionName: string, searchInputId: string, suggestionsListId: string, selectedListId: string) 
    {
        this.collectionName = collectionName;

        const searchInput = document.getElementById(searchInputId);
        const suggestionsList = document.getElementById(suggestionsListId);
        const selectedList = document.getElementById(selectedListId);

        if (!(searchInput instanceof HTMLInputElement)) throw new Error("searchInput není input");
        if (!(suggestionsList instanceof HTMLUListElement)) throw new Error("suggestionsList není ul");
        if (!(selectedList instanceof HTMLUListElement)) throw new Error("selectedList není ul");

        this.searchInput = searchInput;
        this.suggestionsList = suggestionsList;
        this.selectedList = selectedList;

        this.selectedList.innerHTML = "";
        this.suggestionsList.innerHTML = "";

        this.#addEventListeners();
    }

    async loadData(): Promise<void>
    {
        this.collectionDocuments = await Firebase.readDataAsync(this.collectionName);
    }

    removeAllSelectedItems(): void
    {
        this.selectedItems = [];
    }

    #addEventListeners(): void
    {
        this.searchInput.addEventListener("input", () => 
        {
            this.selectedIndex = -1;

            const query = this.searchInput.value.toLowerCase();

            if (!query) return;

            this.suggestionsList.innerHTML = "";

            this.collectionDocuments
                .filter(item => item.name.toLowerCase().includes(query) && !this.selectedItems.includes(item.name))
                .forEach(item => 
                {
                    const li = document.createElement("li");
                    li.textContent = item.name;

                    li.addEventListener("click", () => this.addSelectedItem(item.name));

                    this.suggestionsList.appendChild(li);
                });
        });

        this.searchInput.addEventListener("keydown", (event: KeyboardEvent) =>
        {
            const items = this.suggestionsList.querySelectorAll<HTMLLIElement>("li");

            if (event.key === "ArrowDown") 
            {
                event.preventDefault();

                if (items.length > 0)
                {
                    this.selectedIndex = (this.selectedIndex + 1) % items.length;
                    this.markSelectedItem(items);
                }
            } 
            else if (event.key === "ArrowUp") 
            {
                event.preventDefault();

                if (items.length > 0)
                {
                    this.selectedIndex = (this.selectedIndex - 1 + items.length) % items.length;
                    this.markSelectedItem(items);
                }
            } 
            else if (event.key === "Enter" && this.searchInput.value.trim() !== "") 
            {
                event.preventDefault();

                let newItem = this.searchInput.value.trim();

                if (this.selectedIndex > -1 && items[this.selectedIndex])
                {
                    newItem = items[this.selectedIndex].textContent ?? newItem;
                }

                if (!this.selectedItems.includes(newItem)) 
                {
                    this.addSelectedItem(newItem);
                }

                this.searchInput.value = "";
                this.suggestionsList.innerHTML = "";
            }
        });

        document.addEventListener("click", (e: MouseEvent) => 
        {
            if (e.target !== this.searchInput) 
            {
                this.suggestionsList.innerHTML = "";
                this.searchInput.value = "";
                this.selectedIndex = -1;
            }
        });
    }

    addSelectedItem(item: string): void
    {
        if (!this.selectedItems.includes(item)) 
        {
            this.selectedItems.push(item);

            const li = document.createElement("li");
            li.textContent = item;

            const removeBtn = document.createElement("button");
            removeBtn.textContent = "×";

            removeBtn.addEventListener("click", () => 
            {
                this.selectedItems = this.selectedItems.filter(i => i !== item);
                li.remove();
            });

            li.appendChild(removeBtn);
            this.selectedList.appendChild(li);

            this.#addItemToFirestoreIfNeeded(item);
        }

        this.searchInput.value = "";
        this.suggestionsList.innerHTML = "";
        this.selectedIndex = -1;
    }

    markSelectedItem(items: NodeListOf<HTMLLIElement>): void
    {
        items.forEach((item, index) => 
        {
            item.style.background = index === this.selectedIndex ? "#ddd" : "white";
        });
    }

    async #addItemToFirestoreIfNeeded(itemToAdd: string): Promise<void>
    {
        if (!this.collectionDocuments.some(item => item.name === itemToAdd))
        {
            await Firebase.addObjectToCollection(this.collectionName, { name: itemToAdd });
            await this.loadData();
        }
    }
}