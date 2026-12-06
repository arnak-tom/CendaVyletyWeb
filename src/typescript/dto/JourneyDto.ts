export type JourneyDto = 
{
    journeyId: string;
    title: string;
    year: number;

    journeyDate: Date;

    journeyMembers: string[];
    routePoints: string[];

    routeLength?: number;
    metersClimbed?: number;
    altitudeLowest?: number;
    altitudeHighest?: number;

    photoGalleryThumbnailUrl?: string;
    journeyRouteThumbnailUrl?: string;
    journeyRouteUrl?: string;

    photoGalleryItems?: {
        url: string;
        description?: string | null;
    }[];

    restaurantsHtml?: string;
    storyHtml?: string;

    status?: string;
};