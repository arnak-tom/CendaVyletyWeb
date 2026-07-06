import { db } from "./typescript/components/FireBaseConfig.js";
import { Firebase } from "./typescript/components/Firebase.js";
import { ConvertUtil } from "./typescript/utils/ConvertUtil.js";
import { Whisperer } from "./typescript/components/Whisperer.js";
import { RichTextEditor } from "./typescript/components/RichTextEditor.js";
import { collection, getDocs, updateDoc, doc, addDoc, deleteDoc, Timestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

export class FormAdministration {
    constructor(parentAdministration) {
        this.parentAdministration = parentAdministration;
        this.journeyMemberWhisperer = null;
        this.routePointWhisperer = null;
        this.restaurantEditor = null;
        this.storyEditor = null;

        this.#initFormInfrastructure();
    }

    addEventListeners() {
        const dataForm = document.getElementById("dataForm");

        if (dataForm) {
            dataForm.addEventListener("submit", async (event) => {
                event.preventDefault();
                await this.submitJourneyForm();
            });
        }

        const resetButton = document.getElementById("reset-journey-form-button");

        if (resetButton) {
            resetButton.addEventListener("click", () => this.resetForm());
        }

        const cancelButton = document.getElementById("cancelButton");

        if (cancelButton) {
            cancelButton.addEventListener("click", () => this.hideModal());
        }

        const confirmButton = document.getElementById("confirmButton");

        if (confirmButton) {
            confirmButton.addEventListener("click", async () => {
                const itemToDeleteTitle = document.getElementById("itemToDelete-title");

                if (itemToDeleteTitle?.dataset.itemId) {
                    await this.deleteJourney(itemToDeleteTitle.dataset.itemId);
                }
            });
        }

        const exportButton = document.getElementById("export-journeys-from-firebase-button");

        if (exportButton) {
            exportButton.addEventListener("click", async () => {
                await this.exportCollection("journeys");
            });
        }

        const importInput = document.getElementById("import-journeys-file");

        if (importInput) {
            importInput.addEventListener("change", async (event) => {
                await this.importCollection(event, "journeys-imported");
            });
        }

        const addPhotoButton = document.getElementById("add-photo-gallery-item-button");

        if (addPhotoButton) {
            addPhotoButton.addEventListener("click", () => {
                this.addPhotoGalleryItem();
            });
        }
    }

    async submitJourneyForm() {
        const dataForm = document.getElementById("dataForm");
        const docIdInput = document.getElementById("docId");

        if (!dataForm || !docIdInput) {
            return;
        }

        const docId = docIdInput.value;
        const urls = document.querySelectorAll('input[name="url[]"]');
        const descriptions = document.querySelectorAll('input[name="description[]"]');
        const photoData = [];

        if (urls && descriptions) {
            urls.forEach((urlInput, index) => {
                const urlValue = urlInput.value.trim();
                const descriptionValue = descriptions[index]?.value.trim();

                if (urlValue) {
                    photoData.push({
                        url: urlValue,
                        description: descriptionValue ?? null
                    });
                }
            });
        }

        const routePoints = Array.from(document.querySelectorAll("#journeyRoutePointsSelected li")).map((li) => li.firstChild.textContent.trim());
        const journeyMembers = Array.from(document.querySelectorAll("#journeyMemberSelected li")).map((li) => li.firstChild.textContent.trim());

        const data = {
            journeyId: document.getElementById("journeyId")?.value ?? "",
            journeyDate: new Date(document.getElementById("journeyDate")?.value ?? ""),
            year: new Date(document.getElementById("journeyDate")?.value ?? "").getFullYear(),
            title: document.getElementById("journeyTitle")?.value ?? "",
            journeyMembers: journeyMembers,
            routeLength: ConvertUtil.convertToNumberOrNull(document.getElementById("routeLength")?.value ?? ""),
            metersClimbed: ConvertUtil.convertToNumberOrNull(document.getElementById("metersClimbed")?.value ?? ""),
            altitudeLowest: ConvertUtil.convertToNumberOrNull(document.getElementById("altitudeLowest")?.value ?? ""),
            altitudeHighest: ConvertUtil.convertToNumberOrNull(document.getElementById("altitudeHighest")?.value ?? ""),
            photoGalleryThumbnailUrl: document.getElementById("photoGalleryThumbnailUrl")?.value?.trim() ?? "",
            journeyRouteThumbnailUrl: document.getElementById("journeyRouteThumbnailUrl")?.value?.trim() ?? "",
            journeyRouteUrl: document.getElementById("journeyRouteUrl")?.value?.trim() ?? "",
            photoGalleryItems: photoData,
            routePoints: routePoints,
            restaurantsHtml: this.restaurantEditor?.getContent() ?? "",
            storyHtml: this.storyEditor?.getContent() ?? "",
            status: document.getElementById("status")?.value ?? "todo"
        };

        if (docId) {
            try {
                const docRef = doc(db, "journeys", docId);
                await updateDoc(docRef, data);
                console.log("Dokument úspěšně aktualizován!");
            }
            catch (error) {
                console.error("Chyba při aktualizaci:", error);
                return;
            }
        }
        else {
            await addDoc(collection(db, "journeys"), data);
        }

        this.resetForm();
        this.parentAdministration.loadJourneysTableDataAsync();

        const cardsButton = document.querySelector('#journeys-view-switcher button[data-view="journeys-cards-view"]');
        cardsButton?.click();
    }

    addPhotoGalleryItem(url, description) {
        const template = document.getElementById("photo-gallery-item-template");
        const container = document.getElementById("photo-gallery-items");

        if (!template || !container) {
            return;
        }

        const div = document.createElement("div");
        div.classList.add("item");

        const clone = template.content.cloneNode(true);

        if (url) {
            clone.querySelector('input[name="url[]"]').value = url;
        }

        if (description) {
            clone.querySelector('input[name="description[]"]').value = description;
        }

        div.appendChild(clone.firstElementChild);
        container.appendChild(div);
    }

    resetForm() {
        const dataForm = document.getElementById("dataForm");
        const docIdInput = document.getElementById("docId");

        if (dataForm) {
            dataForm.reset();
        }

        if (docIdInput) {
            docIdInput.value = "";
        }

        const photoGalleryItems = document.getElementById("photo-gallery-items");
        if (photoGalleryItems) {
            photoGalleryItems.innerHTML = "";
        }

        const journeyMemberSuggestions = document.getElementById("journeyMemberSuggestions");
        const journeyMemberSelected = document.getElementById("journeyMemberSelected");
        const journeyRoutePointSuggestions = document.getElementById("journeyRoutePointSuggestions");
        const journeyRoutePointsSelected = document.getElementById("journeyRoutePointsSelected");

        if (journeyMemberSuggestions) journeyMemberSuggestions.innerHTML = "";
        if (journeyMemberSelected) journeyMemberSelected.innerHTML = "";
        if (journeyRoutePointSuggestions) journeyRoutePointSuggestions.innerHTML = "";
        if (journeyRoutePointsSelected) journeyRoutePointsSelected.innerHTML = "";

        this.journeyMemberWhisperer?.removeAllSelectedItems();
        this.routePointWhisperer?.removeAllSelectedItems();

        this.restaurantEditor?.setContent("");
        this.storyEditor?.setContent("");
    }

    async populateForm(docId) {
        const journey = await Firebase.readDocumentByIdAsync("journeys", docId);

        if (!journey) {
            return;
        }

        const docIdInput = document.getElementById("docId");
        const journeyIdInput = document.getElementById("journeyId");
        const journeyDateInput = document.getElementById("journeyDate");
        const journeyTitleInput = document.getElementById("journeyTitle");
        const routeLengthInput = document.getElementById("routeLength");
        const metersClimbedInput = document.getElementById("metersClimbed");
        const altitudeLowestInput = document.getElementById("altitudeLowest");
        const altitudeHighestInput = document.getElementById("altitudeHighest");
        const photoGalleryThumbnailInput = document.getElementById("photoGalleryThumbnailUrl");
        const journeyRouteThumbnailInput = document.getElementById("journeyRouteThumbnailUrl");
        const journeyRouteUrlInput = document.getElementById("journeyRouteUrl");
        const statusSelect = document.getElementById("status");
        const photoGalleryItems = document.getElementById("photo-gallery-items");

        if (docIdInput) docIdInput.value = docId;
        if (journeyIdInput) journeyIdInput.value = journey.journeyId ?? "";
        if (journeyDateInput) journeyDateInput.value = ConvertUtil.formatFirestoreTimestampForForm(journey.journeyDate);
        if (journeyTitleInput) journeyTitleInput.value = journey.title ?? "";
        if (routeLengthInput) routeLengthInput.value = journey.routeLength ?? "";
        if (metersClimbedInput) metersClimbedInput.value = journey.metersClimbed ?? "";
        if (altitudeLowestInput) altitudeLowestInput.value = journey.altitudeLowest ?? "";
        if (altitudeHighestInput) altitudeHighestInput.value = journey.altitudeHighest ?? "";
        if (photoGalleryThumbnailInput) photoGalleryThumbnailInput.value = journey.photoGalleryThumbnailUrl ?? "";
        if (journeyRouteThumbnailInput) journeyRouteThumbnailInput.value = journey.journeyRouteThumbnailUrl ?? "";
        if (journeyRouteUrlInput) journeyRouteUrlInput.value = journey.journeyRouteUrl ?? "";
        if (statusSelect) statusSelect.value = journey.status ?? "todo";

        if (photoGalleryItems) {
            photoGalleryItems.innerHTML = "";
        }

        if (journey.photoGalleryItems) {
            journey.photoGalleryItems.forEach((item) => {
                this.addPhotoGalleryItem(item.url, item.description);
            });
        }

        await this.#initMemberWhisperer();

        if (journey.journeyMembers) {
            journey.journeyMembers.forEach((member) => {
                this.journeyMemberWhisperer?.addSelectedItem(member);
            });
        }

        await this.#initRoutePointWhisperer();

        if (journey.routePoints) {
            journey.routePoints.forEach((routePoint) => {
                this.routePointWhisperer?.addSelectedItem(routePoint);
            });
        }

        this.#initRestaurantEditor();

        if (journey.restaurantsHtml) {
            this.restaurantEditor?.setContent(journey.restaurantsHtml);
        }

        this.#initStoryEditor();

        if (journey.storyHtml) {
            this.storyEditor?.setContent(journey.storyHtml);
        }
    }

    confirmDelete(id, title) {
        const itemToDeleteTitle = document.getElementById("itemToDelete-title");

        if (!itemToDeleteTitle) {
            return;
        }

        itemToDeleteTitle.innerHTML = title;
        itemToDeleteTitle.dataset.itemId = id;
        this.showModal();
    }

    async deleteJourney(docId) {
        const docRef = doc(db, "journeys", docId);

        try {
            await deleteDoc(docRef);
            const dataTableRow = document.querySelector(`#dataTable tr[data-item-id="${docId}"]`);

            if (dataTableRow) {
                dataTableRow.remove();
            }

            this.resetForm();
            await this.parentAdministration.loadJourneysTableDataAsync();
            console.log("Dokument úspěšně smazán:", docId);
        }
        catch (error) {
            console.error("Chyba při mazání dokumentu:", error);
        }

        this.hideModal();
    }

    showModal() {
        const modalOverlay = document.getElementById("modalOverlay");

        if (modalOverlay) {
            modalOverlay.style.display = "flex";
        }
    }

    hideModal() {
        const modalOverlay = document.getElementById("modalOverlay");

        if (modalOverlay) {
            modalOverlay.style.display = "none";
        }
    }

    async exportCollection(collectionName) {
        const querySnapshot = await getDocs(collection(db, collectionName));

        const data = querySnapshot.docs.map((document) => {
            const docData = document.data();

            if (docData.journeyDate && docData.journeyDate.seconds) {
                const date = new Date(docData.journeyDate.seconds * 1000);
                docData.journeyDate = date;
            }

            docData.routeLength = ConvertUtil.convertToNumberOrNull(docData.routeLength);
            docData.metersClimbed = ConvertUtil.convertToNumberOrNull(docData.metersClimbed);
            docData.altitudeLowest = ConvertUtil.convertToNumberOrNull(docData.altitudeLowest);
            docData.altitudeHighest = ConvertUtil.convertToNumberOrNull(docData.altitudeHighest);

            return { id: document.id, docData };
        });

        const jsonData = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonData], { type: "application/json" });
        const link = document.createElement("a");

        link.href = URL.createObjectURL(blob);
        link.download = `${collectionName}-backup.json`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    async importCollection(event, collectionName) {
        const file = event.target.files[0];

        if (!file) {
            return;
        }

        const reader = new FileReader();

        reader.onload = async (loadEvent) => {
            const jsonData = JSON.parse(loadEvent.target.result);

            for (const item of jsonData) {
                const { id, ...data } = item;

                if (typeof data.docData.journeyDate === "string") {
                    data.docData.journeyDate = Timestamp.fromDate(new Date(data.docData.journeyDate));
                }

                await addDoc(collection(db, collectionName), data.docData);
            }

            alert("Data byla úspěšně obnovena!");
        };

        reader.readAsText(file);
    }

    #initFormInfrastructure() {
        this.#initMemberWhisperer();
        this.#initRoutePointWhisperer();
        this.#initRestaurantEditor();
        this.#initStoryEditor();
    }

    async #initMemberWhisperer() {
        const searchInput = document.getElementById("journeyMember");
        const suggestionsList = document.getElementById("journeyMemberSuggestions");
        const selectedList = document.getElementById("journeyMemberSelected");

        if (!searchInput || !suggestionsList || !selectedList) {
            return;
        }

        this.journeyMemberWhisperer = new Whisperer("journey-members", "journeyMember", "journeyMemberSuggestions", "journeyMemberSelected");
        await this.journeyMemberWhisperer.loadData();
    }

    async #initRoutePointWhisperer() {
        const searchInput = document.getElementById("journeyRoutePoint");
        const suggestionsList = document.getElementById("journeyRoutePointSuggestions");
        const selectedList = document.getElementById("journeyRoutePointsSelected");

        if (!searchInput || !suggestionsList || !selectedList) {
            return;
        }

        this.routePointWhisperer = new Whisperer("route-points", "journeyRoutePoint", "journeyRoutePointSuggestions", "journeyRoutePointsSelected");
        await this.routePointWhisperer.loadData();
    }

    #initRestaurantEditor() {
        const editorContainer = document.getElementById("rich-text-editor-restaurant");

        if (!editorContainer) {
            return;
        }

        this.restaurantEditor = new RichTextEditor("rich-text-editor-restaurant");
        this.restaurantEditor.setContent("<p>Kdepak jsme se občerstvili?</p>");
    }

    #initStoryEditor() {
        const editorContainer = document.getElementById("rich-text-editor-story");

        if (!editorContainer) {
            return;
        }

        this.storyEditor = new RichTextEditor("rich-text-editor-story");
        this.storyEditor.setContent("<p>Jak to šlo?</p>");
    }
}
