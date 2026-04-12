var __classPrivateFieldGet = (this && this.__classPrivateFieldGet) || function (receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
};
var _Whisperer_instances, _Whisperer_addEventListeners, _Whisperer_addItemToFirestoreIfNeeded;
import { Firebase } from './Firebase.js';
export class Whisperer {
    constructor(collectionName, searchInputId, suggestionsListId, selectedListId) {
        _Whisperer_instances.add(this);
        this.selectedIndex = -1;
        this.selectedItems = [];
        this.collectionDocuments = [];
        this.collectionName = collectionName;
        const searchInput = document.getElementById(searchInputId);
        const suggestionsList = document.getElementById(suggestionsListId);
        const selectedList = document.getElementById(selectedListId);
        if (!(searchInput instanceof HTMLInputElement))
            throw new Error("searchInput není input");
        if (!(suggestionsList instanceof HTMLUListElement))
            throw new Error("suggestionsList není ul");
        if (!(selectedList instanceof HTMLUListElement))
            throw new Error("selectedList není ul");
        this.searchInput = searchInput;
        this.suggestionsList = suggestionsList;
        this.selectedList = selectedList;
        this.selectedList.innerHTML = "";
        this.suggestionsList.innerHTML = "";
        __classPrivateFieldGet(this, _Whisperer_instances, "m", _Whisperer_addEventListeners).call(this);
    }
    async loadData() {
        this.collectionDocuments = await Firebase.readDataAsync(this.collectionName);
    }
    removeAllSelectedItems() {
        this.selectedItems = [];
    }
    addSelectedItem(item) {
        if (!this.selectedItems.includes(item)) {
            this.selectedItems.push(item);
            const li = document.createElement("li");
            li.textContent = item;
            const removeBtn = document.createElement("button");
            removeBtn.textContent = "×";
            removeBtn.addEventListener("click", () => {
                this.selectedItems = this.selectedItems.filter(i => i !== item);
                li.remove();
            });
            li.appendChild(removeBtn);
            this.selectedList.appendChild(li);
            __classPrivateFieldGet(this, _Whisperer_instances, "m", _Whisperer_addItemToFirestoreIfNeeded).call(this, item);
        }
        this.searchInput.value = "";
        this.suggestionsList.innerHTML = "";
        this.selectedIndex = -1;
    }
    markSelectedItem(items) {
        items.forEach((item, index) => {
            item.style.background = index === this.selectedIndex ? "#ddd" : "white";
        });
    }
}
_Whisperer_instances = new WeakSet(), _Whisperer_addEventListeners = function _Whisperer_addEventListeners() {
    this.searchInput.addEventListener("input", () => {
        this.selectedIndex = -1;
        const query = this.searchInput.value.toLowerCase();
        if (!query)
            return;
        this.suggestionsList.innerHTML = "";
        this.collectionDocuments
            .filter(item => item.name.toLowerCase().includes(query) && !this.selectedItems.includes(item.name))
            .forEach(item => {
            const li = document.createElement("li");
            li.textContent = item.name;
            li.addEventListener("click", () => this.addSelectedItem(item.name));
            this.suggestionsList.appendChild(li);
        });
    });
    this.searchInput.addEventListener("keydown", (event) => {
        var _a;
        const items = this.suggestionsList.querySelectorAll("li");
        if (event.key === "ArrowDown") {
            event.preventDefault();
            if (items.length > 0) {
                this.selectedIndex = (this.selectedIndex + 1) % items.length;
                this.markSelectedItem(items);
            }
        }
        else if (event.key === "ArrowUp") {
            event.preventDefault();
            if (items.length > 0) {
                this.selectedIndex = (this.selectedIndex - 1 + items.length) % items.length;
                this.markSelectedItem(items);
            }
        }
        else if (event.key === "Enter" && this.searchInput.value.trim() !== "") {
            event.preventDefault();
            let newItem = this.searchInput.value.trim();
            if (this.selectedIndex > -1 && items[this.selectedIndex]) {
                newItem = (_a = items[this.selectedIndex].textContent) !== null && _a !== void 0 ? _a : newItem;
            }
            if (!this.selectedItems.includes(newItem)) {
                this.addSelectedItem(newItem);
            }
            this.searchInput.value = "";
            this.suggestionsList.innerHTML = "";
        }
    });
    document.addEventListener("click", (e) => {
        if (e.target !== this.searchInput) {
            this.suggestionsList.innerHTML = "";
            this.searchInput.value = "";
            this.selectedIndex = -1;
        }
    });
}, _Whisperer_addItemToFirestoreIfNeeded = async function _Whisperer_addItemToFirestoreIfNeeded(itemToAdd) {
    if (!this.collectionDocuments.some(item => item.name === itemToAdd)) {
        await Firebase.addObjectToCollection(this.collectionName, { name: itemToAdd });
        await this.loadData();
    }
};
