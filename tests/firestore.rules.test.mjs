import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { readFile } from "node:fs/promises";
import {
    assertFails,
    assertSucceeds,
    initializeTestEnvironment
} from "@firebase/rules-unit-testing";
import {
    deleteDoc,
    doc,
    getDoc,
    setDoc,
    Timestamp,
    updateDoc
} from "firebase/firestore";

const projectId = "demo-cenda-rules";
const adminUid = "rules-test-admin";
const readerUid = "rules-test-reader";
const googleToken = {
    firebase: {
        sign_in_provider: "google.com",
        identities: {
            "google.com": ["rules-test-user"]
        }
    }
};

let testEnvironment;

before(async () => {
    testEnvironment = await initializeTestEnvironment({
        projectId,
        firestore: {
            rules: await readFile(new URL("../firestore.rules", import.meta.url), "utf8")
        }
    });
});

beforeEach(async () => {
    await testEnvironment.clearFirestore();

    await testEnvironment.withSecurityRulesDisabled(async (context) => {
        const firestore = context.firestore();
        await setDoc(doc(firestore, "users", adminUid), {
            roles: ["reader", "admin"]
        });
        await setDoc(doc(firestore, "users", readerUid), {
            roles: ["reader"]
        });
        await setDoc(doc(firestore, "journeys", "sample-journey"), {
            title: "Testovací výlet"
        });
    });
});

after(async () => {
    await testEnvironment?.cleanup();
});

test("public visitors can read journeys", async () => {
    const firestore = testEnvironment.unauthenticatedContext().firestore();

    await assertSucceeds(
        getDoc(doc(firestore, "journeys", "sample-journey"))
    );
});

test("public visitors cannot update journeys", async () => {
    const firestore = testEnvironment.unauthenticatedContext().firestore();

    await assertFails(
        updateDoc(doc(firestore, "journeys", "sample-journey"), {
            title: "Unauthorized update"
        })
    );
});

test("Google readers can read their own profile but not another user's profile", async () => {
    const firestore = testEnvironment
        .authenticatedContext(readerUid, googleToken)
        .firestore();

    await assertSucceeds(getDoc(doc(firestore, "users", readerUid)));
    await assertFails(getDoc(doc(firestore, "users", adminUid)));
});

test("Google readers cannot create an admin profile", async () => {
    const firestore = testEnvironment
        .authenticatedContext("rules-test-new-user", googleToken)
        .firestore();

    await assertFails(
        setDoc(doc(firestore, "users", "rules-test-new-user"), {
            email: "reader@example.test",
            name: "Reader",
            picture: null,
            roles: ["reader", "admin"],
            createdAt: Timestamp.fromDate(new Date())
        })
    );
});

test("Google readers can create only their own reader profile", async () => {
    const firestore = testEnvironment
        .authenticatedContext("rules-test-new-user", googleToken)
        .firestore();

    await assertSucceeds(
        setDoc(doc(firestore, "users", "rules-test-new-user"), {
            email: "reader@example.test",
            name: "Reader",
            picture: null,
            roles: ["reader"],
            createdAt: Timestamp.fromDate(new Date())
        })
    );
});

test("admins can update journeys and readers cannot", async () => {
    const adminFirestore = testEnvironment
        .authenticatedContext(adminUid, googleToken)
        .firestore();
    const readerFirestore = testEnvironment
        .authenticatedContext(readerUid, googleToken)
        .firestore();

    await assertSucceeds(
        updateDoc(doc(adminFirestore, "journeys", "sample-journey"), {
            title: "Admin update"
        })
    );
    await assertFails(
        updateDoc(doc(readerFirestore, "journeys", "sample-journey"), {
            title: "Reader update"
        })
    );
});

test("admins can write auxiliary collections and imported journeys", async () => {
    const firestore = testEnvironment
        .authenticatedContext(adminUid, googleToken)
        .firestore();

    await assertSucceeds(
        setDoc(doc(firestore, "journey-members", "member"), { name: "Member" })
    );
    await assertSucceeds(
        setDoc(doc(firestore, "route-points", "point"), { name: "Point" })
    );
    await assertSucceeds(
        setDoc(doc(firestore, "journeys-imported", "imported"), {
            title: "Imported"
        })
    );
});

test("readers cannot write auxiliary collections or imported journeys", async () => {
    const firestore = testEnvironment
        .authenticatedContext(readerUid, googleToken)
        .firestore();

    await assertFails(
        setDoc(doc(firestore, "journey-members", "member"), { name: "Member" })
    );
    await assertFails(
        setDoc(doc(firestore, "route-points", "point"), { name: "Point" })
    );
    await assertFails(
        setDoc(doc(firestore, "journeys-imported", "imported"), {
            title: "Imported"
        })
    );
});

test("unknown collections deny access by default", async () => {
    const firestore = testEnvironment.unauthenticatedContext().firestore();

    await assertFails(
        setDoc(doc(firestore, "unlisted-collection", "document"), { value: 1 })
    );
});
