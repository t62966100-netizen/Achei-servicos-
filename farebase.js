// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCJHeNQsIF8Y-uniQvcF3KQWnWz-wI68zE",
  authDomain: "achei-servicos-fb522.firebaseapp.com",
  projectId: "achei-servicos-fb522",
  storageBucket: "achei-servicos-fb522.firebasestorage.app",
  messagingSenderId: "517939006102",
  appId: "1:517939006102:web:19d82d61c941d0595a50b7",
  
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Configurações adicionais
const storage = firebase.storage();

// Funções de Autenticação
async function registerUser(email, password, userData) {
    try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        await db.collection('users').doc(user.uid).set({
            ...userData,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        return { success: true, user };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function loginUser(email, password) {
    try {
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        return { success: true, user: userCredential.user };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

function logout() {
    return auth.signOut();
}

// Funções do Firestore
async function getProfessionals(filters = {}) {
    let query = db.collection('professionals');
    
    if (filters.category) {
        query = query.where('profession', '==', filters.category);
    }
    
    if (filters.neighborhood) {
        query = query.where('neighborhood', '==', filters.neighborhood);
    }
    
    if (filters.search) {
        // Busca por nome (simplificada)
        query = query.where('name', '>=', filters.search)
                     .where('name', '<=', filters.search + '\uf8ff');
    }
    
    const snapshot = await query.get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

async function getProfessionalById(id) {
    const doc = await db.collection('professionals').doc(id).get();
    if (doc.exists) {
        return { id: doc.id, ...doc.data() };
    }
    return null;
}

async function addReview(professionalId, review) {
    return db.collection('professionals').doc(professionalId)
        .collection('reviews').add({
            ...review,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
}

async function updateProfessionalProfile(professionalId, data) {
    return db.collection('professionals').doc(professionalId).update(data);
}

// Observer de autenticação
auth.onAuthStateChanged(user => {
    if (user) {
        console.log('Usuário logado:', user.uid);
        // Atualizar UI para usuário logado
    } else {
        console.log('Usuário não logado');
    }
});