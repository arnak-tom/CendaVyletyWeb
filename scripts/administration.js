import { TableAdministration } from "./table.js";
import { FormAdministration } from "./form.js";

export class Administration {
    static #instance;

    constructor() {
        if (Administration.#instance) {
            return Administration.#instance;
        }

        this.tableAdministration = new TableAdministration(this);
        this.formAdministration = new FormAdministration(this);

        Administration.#instance = this;
    }

    async loadJourneysTableDataAsync() {
        return this.tableAdministration.loadJourneysTableDataAsync();
    }

    addEventListeners() {
        this.tableAdministration.addEventListeners();
        this.formAdministration.addEventListeners();
    }

    submitJourneyForm() {
        return this.formAdministration.submitJourneyForm();
    }

    resetForm() {
        return this.formAdministration.resetForm();
    }

    populateForm(docId) {
        return this.formAdministration.populateForm(docId);
    }

    confirmDelete(id, title) {
        return this.formAdministration.confirmDelete(id, title);
    }

    deleteJourney(docId) {
        return this.formAdministration.deleteJourney(docId);
    }

    showModal() {
        return this.formAdministration.showModal();
    }

    hideModal() {
        return this.formAdministration.hideModal();
    }

    addPhotoGalleryItem(url, description) {
        return this.formAdministration.addPhotoGalleryItem(url, description);
    }

    exportCollection(collectionName) {
        return this.formAdministration.exportCollection(collectionName);
    }

    importCollection(event, collectionName) {
        return this.formAdministration.importCollection(event, collectionName);
    }
}