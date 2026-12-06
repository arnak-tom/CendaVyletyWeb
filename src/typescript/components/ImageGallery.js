export class ImageGallery {
    constructor(modalImgElementId, modalDivElementId) {
        this.MIN_WIDTH_PX = 300;
        this.MAX_WIDTH_PX = 3000;
        this.WIDTH_STEP_PX = 50;
        this.shiftX = 0;
        this.shiftY = 0;
        this.touchStartX = 0;
        this.touchEndX = 0;
        if (ImageGallery.instance) {
            return ImageGallery.instance; // Pokud už existuje, vrať tu starou
        }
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
        ImageGallery.instance = this;
    }
    init() {
        // 1. Delegování pro OTEVŘENÍ galerie (náhledy)
        // Sledujeme kliknutí kdekoli, ale reagujeme jen na .journey-thumbnail
        document.addEventListener('click', (e) => {
            // 1. Přetypujeme target na HTMLElement, abychom mohli volat .closest()
            const target = e.target;
            // 2. Ošetříme případ, kdy target neexistuje (i když u clicku existuje skoro vždy)
            if (!target)
                return;
            const thumbnail = target.closest('.journey-thumbnail');
            if (thumbnail) {
                this.openGallery(thumbnail);
            }
        });
        // 2. Delegování pro OVLÁDÁNÍ galerie (vnitřek modálu)
        this.modalDiv.addEventListener('click', (e) => {
            const target = e.target;
            //Ošetříme případ, kdy target neexistuje (i když u clicku existuje skoro vždy)
            if (!target)
                return;
            if (target.closest('.next')) {
                this.nextImage();
            }
            else if (target.closest('.prev')) {
                this.previousImage();
            }
            else if (target.closest('.close')) {
                this.closeGallery();
            }
        });
        this.modalDiv.addEventListener("wheel", (e) => {
            e.preventDefault();
            this.zoomImageByWheel(e);
        });
        this.modalImg.addEventListener("mousedown", (e) => this.onImageMouseDown(e));
        this.modalDiv.addEventListener("mouseup", () => this.onImageMouseUp());
        this.modalDiv.addEventListener('touchstart', (e) => {
            this.touchStartX = e.changedTouches[0].screenX;
        }, { passive: true }); // Start může být passive
        this.modalDiv.addEventListener('touchend', (e) => {
            this.touchEndX = e.changedTouches[0].screenX;
            const diff = this.touchEndX - this.touchStartX;
            if (Math.abs(diff) > ImageGallery.TOUCH_TRESHOLD) {
                e.preventDefault(); // Zabrání prokliknutí/scrollování po detekci swipu
                if (diff < 0) {
                    this.nextImage(); // Tah doleva -> Další
                }
                else {
                    this.previousImage(); // Tah doprava -> Předchozí
                }
            }
        }, { passive: false }); // Tady musí být false, aby fungoval preventDefault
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
        this.modalDiv.removeEventListener('mousemove', this.onMouseMoveHandler);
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
ImageGallery.instance = null;
ImageGallery.TOUCH_TRESHOLD = 50; // minimální vzdálenost tahu
