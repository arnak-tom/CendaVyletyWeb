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
var _Navigation_instances, _a, _Navigation_instance, _Navigation_addYearJourneyNodes, _Navigation_addYearNode, _Navigation_addNavToggleEventListener, _Navigation_getUniqueYearsSet;
import { ConvertUtil } from '../utils/ConvertUtil.js';
import { ImageGallery } from './ImageGallery.js';
export class Navigation {
    constructor() {
        _Navigation_instances.add(this);
        if (__classPrivateFieldGet(_a, _a, "f", _Navigation_instance)) {
            return __classPrivateFieldGet(_a, _a, "f", _Navigation_instance);
        }
        __classPrivateFieldSet(_a, _a, this, "f", _Navigation_instance);
    }
    buildNavigation(journeysData, callbacks) {
        const ulElement = document.querySelector("#leftNavigation ul");
        ulElement.replaceChildren();
        const yearsSet = __classPrivateFieldGet(this, _Navigation_instances, "m", _Navigation_getUniqueYearsSet).call(this, journeysData);
        const yearsDesc = [...yearsSet].sort((a, b) => b - a);
        yearsDesc.forEach(y => {
            const journeyListElement = __classPrivateFieldGet(this, _Navigation_instances, "m", _Navigation_addYearNode).call(this, ulElement, y);
            const journeysOfYear = journeysData.filter(j => j.year === y);
            __classPrivateFieldGet(this, _Navigation_instances, "m", _Navigation_addYearJourneyNodes).call(this, journeysOfYear, journeyListElement, callbacks);
        });
        __classPrivateFieldGet(this, _Navigation_instances, "m", _Navigation_addNavToggleEventListener).call(this);
    }
}
_a = Navigation, _Navigation_instances = new WeakSet(), _Navigation_addYearJourneyNodes = function _Navigation_addYearJourneyNodes(journeysOfYear, journeyListElement, callbacks) {
    const journeysOfYearSorted = journeysOfYear.sort((a, b) => {
        return b.journeyDate.seconds - a.journeyDate.seconds;
    });
    journeysOfYearSorted.forEach(journey => {
        const newListItem = document.createElement("li");
        newListItem.innerHTML = `<div>${journey.title}</div><div class='journey-date'>${ConvertUtil.formatFirestoreTimestampForDisplay(journey.journeyDate)}</div>`;
        journeyListElement.appendChild(newListItem);
        newListItem.addEventListener('click', async (e) => {
            const leftNavToggle = document.body.querySelector(".main-nav-toggle .material-symbols-outlined");
            if (leftNavToggle) {
                if (window.innerWidth <= 768) {
                    leftNavToggle.click();
                }
            }
            const journeyCard = document.querySelector(`.journey-card[data-doc-id="${journey.docId}"]`);
            if (!journeyCard) {
                console.warn(`Journey card not found for docId=${journey.docId}`);
                return;
            }
            journeyCard.dataset.forceOpen = "true";
            const journeyLabelElement = journeyCard.querySelector('.journey-card-label');
            await callbacks.setJourneyCardContent(journeyLabelElement, new ImageGallery('pictureModal-img', 'pictureModal'));
            callbacks.moveToJourneyCard(journeyCard);
        });
    });
}, _Navigation_addYearNode = function _Navigation_addYearNode(ulElement, year) {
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
}, _Navigation_addNavToggleEventListener = function _Navigation_addNavToggleEventListener() {
    // Zavření/ otevření menu
    document.querySelector(".main-nav-toggle .material-symbols-outlined").addEventListener("click", () => {
        const leftNavigation = document.querySelector("#leftNavigation");
        leftNavigation.classList.toggle("closed");
        leftNavigation.querySelector(".main-navigation-list").classList.toggle("hidden");
        document.querySelector("#search").classList.toggle("hidden");
        document.querySelector("main").classList.toggle("wide");
        const toggleIcon = document.querySelector("#leftNavigation .main-nav-toggle .material-symbols-outlined");
        toggleIcon.textContent = leftNavigation.classList.contains("closed")
            ? "arrow_menu_open"
            : "arrow_menu_close";
    });
}, _Navigation_getUniqueYearsSet = function _Navigation_getUniqueYearsSet(journeysData) {
    const allYears = journeysData.map(j => j.year);
    const yearsSet = new Set(allYears);
    return yearsSet;
};
_Navigation_instance = { value: null };
