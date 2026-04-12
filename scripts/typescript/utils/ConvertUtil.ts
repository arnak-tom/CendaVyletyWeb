// Definice struktury Firebase Timestampu
interface FirestoreTimestamp {
    seconds: number;
    nanoseconds: number;
}

export class ConvertUtil {
    /**
     * Převede Firestore Timestamp na formát DD.MM.YYYY
     */
    static formatFirestoreTimestampForDisplay(firestoreTimestamp: FirestoreTimestamp | null | undefined): string 
    {
        if (!firestoreTimestamp || typeof firestoreTimestamp.seconds !== 'number') 
        {
            return "";
        }

        const date = new Date(firestoreTimestamp.seconds * 1000);

        const day = String(date.getDate()).padStart(2, '0');

        const month = String(date.getMonth() + 1).padStart(2, '0');

        const year = date.getFullYear();

        return `${day}.${month}.${year}`;
    }

    /**
     * Převede Firestore Timestamp na formát YYYY-MM-DD (pro input type="date")
     */
    static formatFirestoreTimestampForForm(timestamp: FirestoreTimestamp | null | undefined): string 
    {
        if (!timestamp || typeof timestamp.seconds !== 'number') 
        {
            return "";
        }

        const date = new Date(timestamp.seconds * 1000);

        const year = date.getFullYear();

        const month = String(date.getMonth() + 1).padStart(2, '0');

        const day = String(date.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }

    /**
     * Převede vstup na číslo, nebo vrátí null, pokud vstup není validní číslo
     */
    static convertToNumberOrNull(value: any): number | null 
    {
        if (typeof value === "number") 
        {
            return isNaN(value) ? null : value;
        }

        if (typeof value === "string") 
        {
            const trimmed = value.trim();

            if (trimmed === "") 
            {
                return null;
            }

            const num = Number(trimmed);
            
            return isNaN(num) ? null : num;
        }
        
        return null;
    }
}