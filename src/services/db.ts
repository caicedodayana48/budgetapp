import { 
  collection, 
  getDocs, 
  addDoc, 
  setDoc, 
  doc, 
  deleteDoc, 
  updateDoc, 
  getDoc,
  writeBatch
} from "firebase/firestore";
import { db } from "../firebase";
import { Transaction } from "../types";
import { MOCK_TRANSACTIONS } from "../data";

/**
 * Fetch all transactions for a specific user from Firestore
 */
export async function getTransactionsFromDB(userId: string): Promise<Transaction[]> {
  if (!userId) return [];
  try {
    const querySnapshot = await getDocs(collection(db, "users", userId, "transactions"));
    const txs: Transaction[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      txs.push({
        id: docSnap.id,
        amount: data.amount,
        category: data.category,
        date: data.date,
        description: data.description || "",
        type: data.type || "expense",
        paymentMethod: data.paymentMethod,
        observations: data.observations,
      });
    });
    // Sort by date descending
    return txs.sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    console.error("Error fetching transactions from Firestore:", error);
    return [];
  }
}

/**
 * Helper to remove undefined values from objects to prevent Firestore errors
 */
function cleanUndefined<T extends object>(obj: T): T {
  const cleaned = { ...obj } as any;
  Object.keys(cleaned).forEach((key) => {
    if (cleaned[key] === undefined) {
      delete cleaned[key];
    }
  });
  return cleaned;
}

/**
 * Add a new transaction for a specific user
 */
export async function addTransactionToDB(userId: string, tx: Omit<Transaction, "id">): Promise<Transaction> {
  if (!userId) throw new Error("User ID is required to add transaction");
  try {
    const cleanedTx = cleanUndefined(tx);
    const docRef = await addDoc(collection(db, "users", userId, "transactions"), cleanedTx);
    return {
      id: docRef.id,
      ...tx
    };
  } catch (error) {
    console.error("Error adding transaction to Firestore:", error);
    throw error;
  }
}

/**
 * Update an existing transaction for a specific user
 */
export async function updateTransactionInDB(userId: string, id: string, tx: Partial<Transaction>): Promise<void> {
  if (!userId) throw new Error("User ID is required to update transaction");
  try {
    const docRef = doc(db, "users", userId, "transactions", id);
    // Remove id from the updated data to avoid self-reference or duplicate id fields
    const { id: _, ...updateData } = tx;
    const cleanedUpdate = cleanUndefined(updateData);
    await updateDoc(docRef, cleanedUpdate);
  } catch (error) {
    console.error("Error updating transaction in Firestore:", error);
    throw error;
  }
}

/**
 * Delete a transaction for a specific user
 */
export async function deleteTransactionFromDB(userId: string, id: string): Promise<void> {
  if (!userId) throw new Error("User ID is required to delete transaction");
  try {
    const docRef = doc(db, "users", userId, "transactions", id);
    await deleteDoc(docRef);
  } catch (error) {
    console.error("Error deleting transaction from Firestore:", error);
    throw error;
  }
}

/**
 * Save monthly budget settings for a specific user
 */
export async function saveMonthlyBudgetToDB(userId: string, budget: number): Promise<void> {
  if (!userId) throw new Error("User ID is required to save budget");
  try {
    const docRef = doc(db, "users", userId, "settings", "budget");
    await setDoc(docRef, { monthlyBudget: budget });
  } catch (error) {
    console.error("Error saving monthly budget to Firestore:", error);
    throw error;
  }
}

/**
 * Fetch monthly budget settings for a specific user
 */
export async function getMonthlyBudgetFromDB(userId: string): Promise<number | null> {
  if (!userId) return null;
  try {
    const docRef = doc(db, "users", userId, "settings", "budget");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data().monthlyBudget as number;
    }
    return null;
  } catch (error) {
    console.error("Error fetching monthly budget from Firestore:", error);
    return null;
  }
}

/**
 * Clear all transactions for a specific user from Firestore
 */
export async function clearAllTransactionsFromDB(userId: string): Promise<void> {
  if (!userId) return;
  try {
    const querySnapshot = await getDocs(collection(db, "users", userId, "transactions"));
    const batch = writeBatch(db);
    querySnapshot.forEach((document) => {
      batch.delete(doc(db, "users", userId, "transactions", document.id));
    });
    await batch.commit();
  } catch (error) {
    console.error("Error clearing transactions in Firestore:", error);
    throw error;
  }
}

/**
 * Reset database to initial mock state for a specific user (repopulates all mock transactions)
 */
export async function resetDatabaseToMock(userId: string): Promise<Transaction[]> {
  if (!userId) throw new Error("User ID is required to reset database");
  try {
    // 1. Clear existing
    await clearAllTransactionsFromDB(userId);
    
    // 2. Set default budget
    await saveMonthlyBudgetToDB(userId, 3500000);
    
    // 3. Populate mock transactions using batch
    const batch = writeBatch(db);
    MOCK_TRANSACTIONS.forEach((tx) => {
      const docRef = doc(collection(db, "users", userId, "transactions"));
      batch.set(docRef, {
        amount: tx.amount,
        category: tx.category,
        date: tx.date,
        description: tx.description,
        type: tx.type || "expense",
        paymentMethod: tx.paymentMethod || "",
        observations: tx.observations || "",
      });
    });
    await batch.commit();
    
    // 4. Return new list
    return await getTransactionsFromDB(userId);
  } catch (error) {
    console.error("Error resetting database to mock:", error);
    throw error;
  }
}
