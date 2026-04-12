import { db } from "./FireBaseConfig.js";
// @ts-ignore
import { collection, query, where, orderBy, doc, getDoc, getDocs, addDoc, Query} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

type WhereCondition = [string, any, any];
type OrderByCondition = [string, "asc" | "desc"];

export class Firebase
{
    /**
     * Obecná metoda pro čtení dat z Firebase
     */
    static async readDataAsync<T = any>(
        collectionName: string, 
        whereConditions: WhereCondition[] = [], 
        orderByConditions: OrderByCondition[] = []
    ): Promise<(T & { docId: string })[]>
    {
        try 
        {
            let q: Query = collection(db, collectionName);

            if (whereConditions.length > 0) 
            {
                whereConditions.forEach(condition => 
                {
                    q = query(q, where(...condition));
                });
            }

            if (orderByConditions.length > 0) 
            {
                orderByConditions.forEach(order => 
                {
                    q = query(q, orderBy(...order));
                });
            }

            const querySnapshot = await getDocs(q);

            const results: (T & { docId: string })[] = [];

            querySnapshot.forEach((docSnap : any) => 
            {
                results.push({
                    docId: docSnap.id,
                    ...(docSnap.data() as T)
                });
            });

            return results;
        } 
        catch (error) 
        {
            console.error("Chyba při načítání dat:", error);
            return [];
        }
    }

    /**
     * Načte jeden dokument podle ID
     */
    static async readDocumentByIdAsync<T = any>(
        collectionName: string, 
        docId: string
    ): Promise<T | null>
    {
        try 
        {
            const docRef = doc(db, collectionName, docId);

            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) 
            {
                return docSnap.data() as T;
            } 
            else 
            {
                return null;
            }
        } 
        catch (error) 
        {
            console.error("Chyba při načítání dokumentu:", error);
            return null;
        }
    }

    /**
     * Přidá objekt do kolekce
     */
    static async addObjectToCollection<T>(
        collectionName: string, 
        objectToAdd: T
    ): Promise<void>
    {
        const collectionRef = collection(db, collectionName);
        await addDoc(collectionRef, objectToAdd);
    }
}