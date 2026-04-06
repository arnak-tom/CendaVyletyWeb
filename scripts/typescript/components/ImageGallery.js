export class ImageGallery {
    constructor(modalImgElementId, modalDivElementId) {
        this.MIN_WIDTH_PX = 300;
        this.MAX_WIDTH_PX = 3000;
        this.WIDTH_STEP_PX = 50;
        this.shiftX = 0;
        this.shiftY = 0;
        this.touchStartX = 0;
        this.touchEndX = 0;
        const modalImg = document.getElementById(modalImgElementId);
        if (!modalImg) {
            throw new Error(`Element s ID '${modalImgElementId}' nebyl nalezen.`);
        }
        this.modalImg = modalImg;
        const modalDiv = document.getElementById(modalDivElementId);
        if (!modalDiv) {
            throw new Error(`Element s ID '${modalDivElementId}' nebyl nalezen.`);
        }
        this.modalDiv = modalDiv;
        this.init();
        this.onMouseMoveHandler = (mouseEvent) => {
            this.moveAt(mouseEvent.pageX, mouseEvent.pageY);
        };
    }
    addThumbNailHandlers(thumbnailElement) {
        thumbnailElement.addEventListener('click', () => {
            this.openGallery(thumbnailElement);
        });
    }
    init() {
        this.modalDiv.addEventListener("wheel", (e) => {
            e.preventDefault();
            this.zoomImageByWheel(e);
        });
        const journeyThumbnails = document.querySelectorAll('.journey-thumbnail');
        journeyThumbnails.forEach((thumbnailElement) => {
            thumbnailElement.addEventListener('click', () => {
                this.openGallery(thumbnailElement);
            });
        });
        const closeGalleryButton = document.querySelector('#pictureModal .close');
        if (closeGalleryButton) {
            closeGalleryButton.addEventListener('click', () => {
                this.closeGallery();
            });
        }
        const previousImageButton = document.querySelector('#pictureModal .prev');
        if (previousImageButton) {
            previousImageButton.addEventListener('click', () => {
                this.previousImage();
            });
        }
        const nextImageButton = document.querySelector('#pictureModal .next');
        if (nextImageButton) {
            nextImageButton.addEventListener('click', () => {
                this.nextImage();
            });
        }
        this.modalDiv.addEventListener('touchstart', (e) => {
            this.touchStartX = e.changedTouches[0].screenX;
        });
        this.modalDiv.addEventListener('touchend', (e) => {
            this.touchEndX = e.changedTouches[0].screenX;
            if (this.touchEndX < this.touchStartX - ImageGallery.TOUCH_TRESHOLD) {
                this.previousImage(); // uživatel swipnul vlevo
            }
            if (this.touchEndX > this.touchStartX + ImageGallery.TOUCH_TRESHOLD) {
                this.nextImage(); // uživatel swipnul vpravo
            }
        });
        this.modalImg.addEventListener("mousedown", (e) => {
            this.onImageMouseDown(e);
        });
        this.modalDiv.addEventListener("mouseup", () => {
            this.onImageMouseUp();
        });
    }
    openGallery(thumbnailElement) {
        var _a;
        const imagesJson = thumbnailElement.getAttribute('data-images');
        if (!imagesJson) {
            throw new Error(`Element s ID '${thumbnailElement.id}' nemá atribut data-images.`);
        }
        this.modalDiv.style.display = 'flex';
        this.modalDiv.setAttribute('data-images', imagesJson);
        this.modalDiv.setAttribute('data-images-current-index', '0');
        // Načtení JSON z atributu data-images
        const images = JSON.parse(imagesJson);
        this.modalImg.src = images[0].url;
        this.modalImg.style.cursor = "grab";
        const imageLabelElement = document.querySelector("#pictureModal .image-label");
        if (imageLabelElement) {
            imageLabelElement.innerHTML = (_a = images[0].description) !== null && _a !== void 0 ? _a : "";
        }
    }
    closeGallery() {
        this.modalDiv.style.display = 'none';
        this.setModalImageToDefault();
    }
    zoomImageByWheel(wheelEvent) {
        wheelEvent.preventDefault();
        const originalWidth = this.modalImg.getBoundingClientRect().width;
        if ((originalWidth < this.MIN_WIDTH_PX) || (originalWidth > this.MAX_WIDTH_PX)) {
            return;
        }
        const newWidth = wheelEvent.deltaY < 0
            ? originalWidth + this.WIDTH_STEP_PX
            : originalWidth - this.WIDTH_STEP_PX;
        if ((newWidth < this.MIN_WIDTH_PX) || (newWidth > this.MAX_WIDTH_PX)) {
            return;
        }
        this.modalImg.style.width = `${newWidth}px`;
        this.modalImg.style.maxWidth = "unset";
        this.modalImg.style.maxHeight = "unset";
    }
    setModalImageToDefault() {
        this.modalImg.src = '';
        this.modalImg.alt = '';
        this.modalImg.style.width = "unset";
        this.modalImg.style.maxWidth = "90%";
        this.modalImg.style.maxHeight = "90%";
        this.modalImg.style.left = "unset";
        this.modalImg.style.top = "unset";
        this.shiftX = 0;
        this.shiftY = 0;
    }
    previousImage() {
        this.changeImage(-1);
    }
    nextImage() {
        this.changeImage(1);
    }
    changeImage(direction) {
        var _a;
        this.setModalImageToDefault();
        const dataImagesAttribute = this.modalDiv.getAttribute('data-images');
        if (!dataImagesAttribute) {
            console.warn(`data-images attribute not found on element with ID ${this.modalDiv.id}.`);
            return;
        }
        const images = JSON.parse(dataImagesAttribute);
        const dataImagesCurrentIndexAttribute = this.modalDiv.getAttribute('data-images-current-index');
        if (!dataImagesCurrentIndexAttribute) {
            console.warn(`data-images-current-index attribute not found on element with ID ${this.modalDiv.id}.`);
            return;
        }
        var currentIndex = (+dataImagesCurrentIndexAttribute + direction + images.length) % images.length;
        this.modalDiv.setAttribute('data-images-current-index', currentIndex.toString());
        this.modalImg.src = images[currentIndex].url;
        const imageLabelElement = document.querySelector("#pictureModal .image-label");
        imageLabelElement && (imageLabelElement.innerHTML = (_a = images[currentIndex].description) !== null && _a !== void 0 ? _a : "");
    }
    onImageMouseDown(mouseEvent) {
        const boundingRect = this.modalImg.getBoundingClientRect();
        this.shiftX = mouseEvent.clientX - boundingRect.left;
        this.shiftY = mouseEvent.clientY - boundingRect.top + window.scrollY;
        this.modalImg.style.cursor = 'grabbing';
        this.modalDiv.append(this.modalImg);
        this.moveAt(mouseEvent.pageX, mouseEvent.pageY);
        this.modalDiv.addEventListener('mousemove', this.onMouseMoveHandler);
    }
    onImageMouseUp() {
        this.modalImg.style.cursor = "grab";
        this.modalDiv.removeEventListener('mousemove', this.onMouseMoveHandler);
    }
    moveAt(pageX, pageY) {
        this.modalImg.style.left = pageX - this.shiftX + 'px';
        this.modalImg.style.top = pageY - this.shiftY + 'px';
    }
}
ImageGallery.TOUCH_TRESHOLD = 50; // minimální vzdálenost tahu
