import { Firebase } from "./typescript/components/Firebase.js";
import { ConvertUtil } from "./typescript/utils/ConvertUtil.js";
import { JourneyWeb } from "./journey-web.js";
import { JourneyWebSecurity } from "./typescript/components/JourneyWebSecurity.js";

export class TableAdministration {
    constructor(parentAdministration) {
        this.parentAdministration = parentAdministration;
    }

    async loadJourneysTableDataAsync() {
        const journeysTable = document.getElementById("journeys-table");

        if (!journeysTable) {
            return [];
        }

        const year = journeysTable.dataset.year ?? "";
        const whereConditions = year ? this.getJourneyYearCondition(year) : [];
        const sortColumn = journeysTable.dataset.sortColumn ?? "journeyDate";
        const sortDirection = journeysTable.dataset.sortDirection ?? "asc";
        const orderByConditions = [[sortColumn, sortDirection]];

        const journeysData = await Firebase.readDataAsync("journeys", whereConditions, orderByConditions);

        this.#populateJourneysTable("dataTable", journeysData);

        return journeysData;
    }

    addEventListeners() {
        const journeysTable = document.getElementById("journeys-table");

        if (journeysTable) {
            journeysTable.addEventListener("click", (event) => this.#handleTableClick(event));
        }

        const yearsSwitch = document.getElementById("journeys-table-years-switch");

        if (yearsSwitch) {
            yearsSwitch.addEventListener("click", (event) => {
                const target = event.target;

                if (!(target instanceof HTMLElement) || !target.classList.contains("switch-item")) {
                    return;
                }

                const year = target.dataset.year ?? "";
                const journeysTable = document.getElementById("journeys-table");

                if (journeysTable) {
                    journeysTable.dataset.year = year;
                }

                this.loadJourneysTableDataAsync();

                document.querySelectorAll("#journeys-table-years-switch .switch-item")
                    .forEach((switchItem) => {
                        switchItem.classList.remove("current");
                    });

                target.classList.add("current");
            });
        }
    }

    getJourneyYearCondition(year) {
        const startOfYear = new Date(`${year}-01-01T00:00:00Z`);
        const endOfYear = new Date(`${year}-12-31T23:59:59Z`);

        return [["journeyDate", ">=", startOfYear], ["journeyDate", "<=", endOfYear]];
    }

    #populateJourneysTable(tbodyId, journeysData) {
        const adminSectionClass = JourneyWebSecurity.isAdmin()
            ? "admin-section"
            : "admin-section hidden";
        const tbody = document.getElementById(tbodyId);

        if (!tbody) {
            return;
        }

        tbody.innerHTML = "";

        journeysData.forEach((journey) => {
            tbody.innerHTML += `
                <tr data-item-id="${journey.docId}">
                    <td class='mobile-hidden-section'></td>
                    <td>${journey.journeyDate ? ConvertUtil.formatFirestoreTimestampForDisplay(journey.journeyDate) : ""}</td>
                    <td><a href="#" class="journey-card-link" data-doc-id="${journey.docId}">${journey.title}</a></td>
                    <td style='text-align: right;'>${journey.routeLength ?? ""} km</td>
                    <td class='mobile-hidden-section' style='text-align: right;'>${journey.metersClimbed ?? ""} m</td>
                    <td class='mobile-hidden-section' style='text-align: right;'>${journey.altitudeLowest ?? ""} m</td>
                    <td class='mobile-hidden-section' style='text-align: right;'>${journey.altitudeHighest ?? ""} m</td>
                    <td class='mobile-hidden-section' style='text-align: center;'>${journey.photoGalleryItems && journey.photoGalleryItems.length ? journey.photoGalleryItems.length : ""}</td>
                    <td class="${adminSectionClass} mobile-hidden-section">
                        <button class="edit-button" data-doc-id="${journey.docId}">✏️</button>
                        <button class="delete-button" data-doc-id="${journey.docId}" data-title="${journey.title}">🗑️</button>
                    </td>
                </tr>`;
        });
    }

    async #handleTableClick(event) {
        const target = event.target;

        if (!(target instanceof HTMLElement)) {
            return;
        }

        const linkTarget = target.closest(".journey-card-link");

        if (linkTarget instanceof HTMLElement) {
            event.preventDefault();
            const docId = linkTarget.dataset.docId;

            if (docId) {
                await JourneyWeb.showCardsViewAsync(docId);
            }

            return;
        }

        if (target.classList.contains("edit-button")) {
            const docId = target.dataset.docId;

            if (docId) {
                const formButton = document.querySelector('#journeys-view-switcher button[data-view="journeys-form-view"]');

                if (formButton) {
                    formButton.dataset.docId = docId;
                    formButton.click();
                    formButton.removeAttribute("data-doc-id");
                }
            }
        }
        else if (target.classList.contains("delete-button")) {
            this.parentAdministration.formAdministration.confirmDelete(target.dataset.docId, target.dataset.title);
        }
        else if (target.classList.contains("sort-button")) {
            this.#sortJourneys(target);
        }
        else if (target.classList.contains("sort-button-img") || target.classList.contains("sort-icon")) {
            this.#sortJourneys(target.closest(".sort-button"));
        }
    }

    #sortJourneys(sortButton) {
        if (!(sortButton instanceof HTMLElement)) {
            return;
        }

        const journeysTable = document.getElementById("journeys-table");

        if (!journeysTable) {
            return;
        }

        const sortColumnOriginal = journeysTable.dataset.sortColumn ?? "journeyDate";
        const sortColumnNew = sortButton.dataset.sortColumn ?? "journeyDate";
        const sortDirectionOriginal = journeysTable.dataset.sortDirection ?? "asc";

        let sortDirectionNew = "desc";

        if ((sortColumnOriginal !== sortColumnNew) || (sortDirectionOriginal === "desc")) {
            sortDirectionNew = "asc";
        }

        journeysTable.dataset.sortDirection = sortDirectionNew;
        journeysTable.dataset.sortColumn = sortColumnNew;

        const sortIcon = sortButton.querySelector(".sort-icon");

        if (sortColumnOriginal !== sortColumnNew) {
            document.querySelectorAll(".sort-icon").forEach((icon) => {
                icon.innerHTML = "";
            });

            if (sortIcon) {
                sortIcon.innerHTML = "▲";
            }
        }

        if (sortIcon) {
            sortIcon.classList.remove("asc");
            sortIcon.classList.remove("desc");
            sortIcon.classList.add(sortDirectionNew);
        }

        this.loadJourneysTableDataAsync();
    }
}
