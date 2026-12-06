import { db } from "./FireBaseConfig.js";
// @ts-ignore
import { collection, query, where, orderBy, doc, getDoc, getDocs, addDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
export class Firebase {
    /**
     * Obecná metoda pro čtení dat z Firebase
     */
    static async readDataAsync(collectionName, whereConditions = [], orderByConditions = []) {
        try {
            let q = collection(db, collectionName);
            if (whereConditions.length > 0) {
                whereConditions.forEach(condition => {
                    q = query(q, where(...condition));
                });
            }
            if (orderByConditions.length > 0) {
                orderByConditions.forEach(order => {
                    q = query(q, orderBy(...order));
                });
            }
            const querySnapshot = await getDocs(q);
            const results = [];
            querySnapshot.forEach((docSnap) => {
                results.push(Object.assign({ docId: docSnap.id }, docSnap.data()));
            });
            return results;
        }
        catch (error) {
            console.error("Chyba při načítání dat:", error);
            return [];
        }
    }
    /**
     * Načte jeden dokument podle ID
     */
    static async readDocumentByIdAsync(collectionName, docId) {
        try {
            const docRef = doc(db, collectionName, docId);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                return docSnap.data();
            }
            else {
                return null;
            }
        }
        catch (error) {
            console.error("Chyba při načítání dokumentu:", error);
            return null;
        }
    }
    /**
     * Přidá objekt do kolekce
     */
    static async addObjectToCollection(collectionName, objectToAdd) {
        const collectionRef = collection(db, collectionName);
        await addDoc(collectionRef, objectToAdd);
    }
}
