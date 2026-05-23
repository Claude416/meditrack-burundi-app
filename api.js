// ============ CONFIGURATION API ============
const API_BASE_URL = 'https://api.meditrack-burundi.win2cop.com/api';
let authToken = localStorage.getItem('authToken') || null;
let currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');

// ============ FONCTION UTILITAIRE POUR LES APPELS API ============
async function apiCall(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers
    };
    
    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });
        
        if (!response.ok) {
            let errorMessage = `Erreur HTTP ${response.status}`;
            try {
                const error = await response.json();
                errorMessage = error.message || error.error || errorMessage;
            } catch (e) {
                errorMessage = await response.text() || errorMessage;
            }
            throw new Error(errorMessage);
        }
        
        // Pour les réponses vides (DELETE, etc.)
        if (response.status === 204) {
            return { success: true };
        }
        
        return await response.json();
    } catch (error) {
        console.error(`API Error (${endpoint}):`, error);
        throw error;
    }
}

// ============ AUTHENTIFICATION ============
async function apiLogin(email, password) {
    try {
        const data = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        
        // Adaptation selon le format de réponse de l'API
        authToken = data.token || data.access_token;
        currentUser = data.user || data;
        
        if (authToken) {
            localStorage.setItem('authToken', authToken);
        }
        if (currentUser) {
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
        }
        
        return { token: authToken, user: currentUser };
    } catch (error) {
        console.error('Erreur login:', error);
        throw error;
    }
}

async function apiLogout() {
    try {
        if (authToken) {
            await apiCall('/auth/logout', { method: 'POST' });
        }
    } catch (error) {
        console.warn('Erreur logout API:', error);
    } finally {
        authToken = null;
        currentUser = null;
        localStorage.removeItem('authToken');
        localStorage.removeItem('currentUser');
    }
}

async function apiGetMe() {
    try {
        const data = await apiCall('/auth/me');
        currentUser = data;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        return currentUser;
    } catch (error) {
        console.error('Erreur récupération profil:', error);
        throw error;
    }
}

async function apiChangePassword(oldPassword, newPassword) {
    return await apiCall('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ oldPassword, newPassword })
    });
}

// ============ PATIENTS ============
async function apiGetPatients(filters = {}) {
    const queryParams = new URLSearchParams();
    Object.keys(filters).forEach(key => {
        if (filters[key]) queryParams.append(key, filters[key]);
    });
    const endpoint = queryParams.toString() ? `/patients?${queryParams}` : '/patients';
    return await apiCall(endpoint);
}

async function apiGetPatientById(id) {
    if (!id) throw new Error('ID patient requis');
    return await apiCall(`/patients/${id}`);
}

async function apiCreatePatient(patientData) {
    const requiredFields = ['nom', 'prenom', 'maladie', 'province'];
    const missingFields = requiredFields.filter(field => !patientData[field]);
    if (missingFields.length > 0) {
        throw new Error(`Champs manquants: ${missingFields.join(', ')}`);
    }
    return await apiCall('/patients', {
        method: 'POST',
        body: JSON.stringify(patientData)
    });
}

async function apiUpdatePatient(id, patientData) {
    if (!id) throw new Error('ID patient requis');
    return await apiCall(`/patients/${id}`, {
        method: 'PUT',
        body: JSON.stringify(patientData)
    });
}

async function apiDeletePatient(id) {
    if (!id) throw new Error('ID patient requis');
    return await apiCall(`/patients/${id}`, {
        method: 'DELETE'
    });
}

async function apiGetPatientStats() {
    return await apiCall('/patients/stats');
}

// ============ CONSULTATIONS ============
async function apiGetConsultations(patientId) {
    if (!patientId) throw new Error('ID patient requis');
    return await apiCall(`/patients/${patientId}/consultations`);
}

async function apiCreateConsultation(patientId, consultationData) {
    if (!patientId) throw new Error('ID patient requis');
    const requiredFields = ['date', 'tension_systolique', 'tension_diastolique'];
    const missingFields = requiredFields.filter(field => !consultationData[field]);
    if (missingFields.length > 0) {
        console.warn(`Champs optionnels manquants: ${missingFields.join(', ')}`);
    }
    return await apiCall(`/patients/${patientId}/consultations`, {
        method: 'POST',
        body: JSON.stringify(consultationData)
    });
}

async function apiGetConsultationById(id) {
    if (!id) throw new Error('ID consultation requis');
    return await apiCall(`/consultations/${id}`);
}

async function apiUpdateConsultation(id, consultationData) {
    if (!id) throw new Error('ID consultation requis');
    return await apiCall(`/consultations/${id}`, {
        method: 'PUT',
        body: JSON.stringify(consultationData)
    });
}

async function apiDeleteConsultation(id) {
    if (!id) throw new Error('ID consultation requis');
    return await apiCall(`/consultations/${id}`, {
        method: 'DELETE'
    });
}

// ============ FOLLOW-UPS (Suivis) ============
async function apiGetFollowUps(patientId) {
    if (!patientId) throw new Error('ID patient requis');
    return await apiCall(`/patients/${patientId}/follow-ups`);
}

async function apiCreateFollowUp(patientId, followUpData) {
    if (!patientId) throw new Error('ID patient requis');
    return await apiCall(`/patients/${patientId}/follow-ups`, {
        method: 'POST',
        body: JSON.stringify(followUpData)
    });
}

async function apiGetFollowUpById(id) {
    if (!id) throw new Error('ID follow-up requis');
    return await apiCall(`/follow-ups/${id}`);
}

async function apiUpdateFollowUp(id, followUpData) {
    if (!id) throw new Error('ID follow-up requis');
    return await apiCall(`/follow-ups/${id}`, {
        method: 'PUT',
        body: JSON.stringify(followUpData)
    });
}

async function apiDeleteFollowUp(id) {
    if (!id) throw new Error('ID follow-up requis');
    return await apiCall(`/follow-ups/${id}`, {
        method: 'DELETE'
    });
}

// ============ TREATMENTS ============
async function apiGetTreatments(patientId) {
    if (!patientId) throw new Error('ID patient requis');
    return await apiCall(`/patients/${patientId}/treatments`);
}

async function apiCreateTreatment(patientId, treatmentData) {
    if (!patientId) throw new Error('ID patient requis');
    return await apiCall(`/patients/${patientId}/treatments`, {
        method: 'POST',
        body: JSON.stringify(treatmentData)
    });
}

async function apiGetTreatmentById(id) {
    if (!id) throw new Error('ID traitement requis');
    return await apiCall(`/treatments/${id}`);
}

async function apiUpdateTreatment(id, treatmentData) {
    if (!id) throw new Error('ID traitement requis');
    return await apiCall(`/treatments/${id}`, {
        method: 'PUT',
        body: JSON.stringify(treatmentData)
    });
}

async function apiDeleteTreatment(id) {
    if (!id) throw new Error('ID traitement requis');
    return await apiCall(`/treatments/${id}`, {
        method: 'DELETE'
    });
}

// ============ DASHBOARD ============
async function apiGetDashboard() {
    return await apiCall('/dashboard');
}

async function apiGetRecentActivity() {
    return await apiCall('/dashboard/recent-activity');
}

async function apiGetGeographicData() {
    return await apiCall('/dashboard/geographic');
}

// ============ AUTRES ENDPOINTS ============
async function apiGetEtablissements() {
    return await apiCall('/etablissements');
}

async function apiGetFacilities() {
    return await apiCall('/facilities');
}

async function apiGetActors() {
    return await apiCall('/actors');
}

async function apiGetUsers() {
    return await apiCall('/users');
}

async function apiGetUserById(id) {
    if (!id) throw new Error('ID utilisateur requis');
    return await apiCall(`/users/${id}`);
}

async function apiCreateUser(userData) {
    return await apiCall('/users', {
        method: 'POST',
        body: JSON.stringify(userData)
    });
}

async function apiUpdateUser(id, userData) {
    if (!id) throw new Error('ID utilisateur requis');
    return await apiCall(`/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(userData)
    });
}

async function apiDeleteUser(id) {
    if (!id) throw new Error('ID utilisateur requis');
    return await apiCall(`/users/${id}`, {
        method: 'DELETE'
    });
}

async function apiGetPathologies() {
    return await apiCall('/pathologies');
}

async function apiGetComplications() {
    return await apiCall('/complications');
}

async function apiGetKapSurveys() {
    return await apiCall('/kap-surveys');
}

async function apiCreateKapSurvey(surveyData) {
    return await apiCall('/kap-surveys', {
        method: 'POST',
        body: JSON.stringify(surveyData)
    });
}

// ============ FONCTIONS UTILITAIRES ============
function isAuthenticated() {
    return !!authToken;
}

function getAuthToken() {
    return authToken;
}

function getCurrentUser() {
    return currentUser;
}

async function refreshAuth() {
    if (authToken) {
        try {
            await apiGetMe();
            return true;
        } catch (error) {
            console.error('Token invalide, déconnexion nécessaire');
            await apiLogout();
            return false;
        }
    }
    return false;
}

// ============ SYNCHRONISATION AVEC L'INTERFACE ============
async function syncPatientsToLocal() {
    try {
        const apiPatients = await apiGetPatients();
        return apiPatients.map(patient => ({
            id: patient.id,
            nom: patient.nom || patient.lastName,
            prenom: patient.prenom || patient.firstName,
            maladie: patient.maladie || patient.disease,
            dateDiagnostic: patient.dateDiagnostic || patient.diagnosisDate,
            province: patient.province,
            commune: patient.commune,
            age: patient.age,
            sexe: patient.sexe || patient.gender,
            telephone: patient.telephone,
            stade: patient.stade || patient.stage,
            traitement: patient.traitement || patient.treatment,
            dernierRDV: patient.dernierRDV || patient.lastAppointment
        }));
    } catch (error) {
        console.error('Erreur synchronisation patients:', error);
        return [];
    }
}

// ============ EXPORT DES FONCTIONS (pour compatibilité) ============
// Si vous utilisez des modules ES6, décommentez ce qui suit:
/*
export {
    apiCall,
    apiLogin,
    apiLogout,
    apiGetMe,
    apiChangePassword,
    apiGetPatients,
    apiGetPatientById,
    apiCreatePatient,
    apiUpdatePatient,
    apiDeletePatient,
    apiGetPatientStats,
    apiGetConsultations,
    apiCreateConsultation,
    apiGetConsultationById,
    apiUpdateConsultation,
    apiDeleteConsultation,
    apiGetFollowUps,
    apiCreateFollowUp,
    apiGetFollowUpById,
    apiUpdateFollowUp,
    apiDeleteFollowUp,
    apiGetTreatments,
    apiCreateTreatment,
    apiGetTreatmentById,
    apiUpdateTreatment,
    apiDeleteTreatment,
    apiGetDashboard,
    apiGetRecentActivity,
    apiGetGeographicData,
    apiGetEtablissements,
    apiGetFacilities,
    apiGetActors,
    apiGetUsers,
    apiGetUserById,
    apiCreateUser,
    apiUpdateUser,
    apiDeleteUser,
    apiGetPathologies,
    apiGetComplications,
    apiGetKapSurveys,
    apiCreateKapSurvey,
    isAuthenticated,
    getAuthToken,
    getCurrentUser,
    refreshAuth,
    syncPatientsToLocal
};
*/

// Pour utilisation globale dans le navigateur
if (typeof window !== 'undefined') {
    window.API_BASE_URL = API_BASE_URL;
    window.apiCall = apiCall;
    window.apiLogin = apiLogin;
    window.apiLogout = apiLogout;
    window.apiGetMe = apiGetMe;
    window.apiChangePassword = apiChangePassword;
    window.apiGetPatients = apiGetPatients;
    window.apiGetPatientById = apiGetPatientById;
    window.apiCreatePatient = apiCreatePatient;
    window.apiUpdatePatient = apiUpdatePatient;
    window.apiDeletePatient = apiDeletePatient;
    window.apiGetPatientStats = apiGetPatientStats;
    window.apiGetConsultations = apiGetConsultations;
    window.apiCreateConsultation = apiCreateConsultation;
    window.apiGetConsultationById = apiGetConsultationById;
    window.apiUpdateConsultation = apiUpdateConsultation;
    window.apiDeleteConsultation = apiDeleteConsultation;
    window.apiGetFollowUps = apiGetFollowUps;
    window.apiCreateFollowUp = apiCreateFollowUp;
    window.apiGetFollowUpById = apiGetFollowUpById;
    window.apiUpdateFollowUp = apiUpdateFollowUp;
    window.apiDeleteFollowUp = apiDeleteFollowUp;
    window.apiGetTreatments = apiGetTreatments;
    window.apiCreateTreatment = apiCreateTreatment;
    window.apiGetTreatmentById = apiGetTreatmentById;
    window.apiUpdateTreatment = apiUpdateTreatment;
    window.apiDeleteTreatment = apiDeleteTreatment;
    window.apiGetDashboard = apiGetDashboard;
    window.apiGetRecentActivity = apiGetRecentActivity;
    window.apiGetGeographicData = apiGetGeographicData;
    window.apiGetEtablissements = apiGetEtablissements;
    window.apiGetFacilities = apiGetFacilities;
    window.apiGetActors = apiGetActors;
    window.apiGetUsers = apiGetUsers;
    window.apiGetUserById = apiGetUserById;
    window.apiCreateUser = apiCreateUser;
    window.apiUpdateUser = apiUpdateUser;
    window.apiDeleteUser = apiDeleteUser;
    window.apiGetPathologies = apiGetPathologies;
    window.apiGetComplications = apiGetComplications;
    window.apiGetKapSurveys = apiGetKapSurveys;
    window.apiCreateKapSurvey = apiCreateKapSurvey;
    window.isAuthenticated = isAuthenticated;
    window.getAuthToken = getAuthToken;
    window.getCurrentUser = getCurrentUser;
    window.refreshAuth = refreshAuth;
    window.syncPatientsToLocal = syncPatientsToLocal;
}

console.log('✅ API.js chargé - Configuration:', { API_BASE_URL, authToken: !!authToken });
