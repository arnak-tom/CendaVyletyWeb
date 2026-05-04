import { JourneyWeb }   from './journey-web.js'
import { ImageGallery } from './typescript/components/ImageGallery.js'
import { Navigation }   from './typescript/components/Navigation.js'
import { SearchField } from './typescript/components/SearchField.js'

const imageGallery = new ImageGallery('pictureModal-img', 'pictureModal');

const cardsData = await JourneyWeb.createCards();

const navigation = new Navigation();

const searchField = await new SearchField().init();

const journeyCards = document.querySelectorAll('.journey-card');

journeyCards.forEach((journeyCard) => 
{
    const journeyCardLabel = journeyCard.querySelector(".journey-card-label");

    journeyCardLabel.addEventListener('click', (e) => 
    {
        JourneyWeb.setJourneyCardContent(e.target, imageGallery);
    });
});

const firstJourneyCardLabel = document.body.querySelector(".journey-card-label");

firstJourneyCardLabel.click();

