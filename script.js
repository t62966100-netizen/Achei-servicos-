// Variáveis globais
let currentUser = null;
let selectedRating = 0;
let currentProfessionalId = null;

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    loadCategories();
    loadFeaturedProfessionals();
    initializeAuthListener();
    setupEventListeners();
});

// Carregar categorias
function loadCategories() {
    const categories = [
        { name: 'Eletricista', icon: 'fas fa-bolt' },
        { name: 'Encanador', icon: 'fas fa-wrench' },
        { name: 'Pedreiro', icon: 'fas fa-hard-hat' },
        { name: 'Manicure', icon: 'fas fa-hand-sparkles' },
        { name: 'Mecânico', icon: 'fas fa-car' },
        { name: 'Motoboy', icon: 'fas fa-motorcycle' },
        { name: 'Diarista', icon: 'fas fa-broom' },
        { name: 'Cabeleireiro', icon: 'fas fa-cut' },
        { name: 'Pintor', icon: 'fas fa-paint-roller' },
        { name: 'Personal', icon: 'fas fa-dumbbell' },
        { name: 'Professor', icon: 'fas fa-chalkboard-teacher' },
        { name: 'Advogado', icon: 'fas fa-gavel' }
    ];

    const categoryGrid = document.getElementById('categoryGrid');
    if (categoryGrid) {
        categoryGrid.innerHTML = categories.map(cat => `
            <div class="category-card" onclick="searchByCategory('${cat.name}')">
                <i class="${cat.icon}"></i>
                <span>${cat.name}</span>
            </div>
        `).join('');
    }

    // Carregar select de categorias
    const categorySelect = document.getElementById('categoryFilter');
    if (categorySelect) {
        categorySelect.innerHTML = '<option value="">Todas as categorias</option>' +
            categories.map(cat => `<option value="${cat.name}">${cat.name}</option>`).join('');
    }
}

// Carregar profissionais em destaque
async function loadFeaturedProfessionals() {
    try {
        const snapshot = await db.collection('professionals')
            .orderBy('rating', 'desc')
            .limit(6)
            .get();

        const professionals = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        displayProfessionals(professionals, 'featuredProfessionals');
    } catch (error) {
        console.error('Erro ao carregar profissionais:', error);
    }
}

// Exibir profissionais
function displayProfessionals(professionals, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (professionals.length === 0) {
        container.innerHTML = '<p class="no-results">Nenhum profissional encontrado.</p>';
        return;
    }

    container.innerHTML = professionals.map(prof => `
        <div class="professional-card" onclick="viewProfile('${prof.id}')">
            <div class="card-image">
                <img src="${prof.photoURL || 'https://via.placeholder.com/300x200'}" alt="${prof.name}">
            </div>
            <div class="card-info">
                <h4>${prof.name}</h4>
                <p class="profession-badge">${prof.profession}</p>
                <div class="rating">
                    ${generateStars(prof.rating || 0)}
                    <span>(${prof.reviewsCount || 0})</span>
                </div>
                <p class="location"><i class="fas fa-map-marker-alt"></i> ${prof.neighborhood}, ${prof.city}</p>
                <p class="price">R$ ${prof.price}</p>
                <div class="card-buttons">
                    <a href="https://wa.me/55${prof.whatsapp}" class="btn-whatsapp" target="_blank">
                        <i class="fab fa-whatsapp"></i> WhatsApp
                    </a>
                    <button class="btn-view" onclick="event.stopPropagation(); viewProfile('${prof.id}')">
                        Ver perfil
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Gerar estrelas de avaliação
function generateStars(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            stars += '<i class="fas fa-star"></i>';
        } else if (i - 0.5 <= rating) {
            stars += '<i class="fas fa-star-half-alt"></i>';
        } else {
            stars += '<i class="far fa-star"></i>';
        }
    }
    return stars;
}

// Buscar profissionais
async function searchProfessionals() {
    const searchTerm = document.getElementById('searchProfessional')?.value;
    const category = document.getElementById('categoryFilter')?.value;
    const neighborhood = document.getElementById('neighborhoodFilter')?.value;

    let query = db.collection('professionals');

    if (category) {
        query = query.where('profession', '==', category);
    }

    if (neighborhood) {
        query = query.where('neighborhood', '==', neighborhood);
    }

    if (searchTerm) {
        // Busca aproximada por nome
        const snapshot = await query.get();
        const professionals = snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .filter(prof => 
                prof.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                prof.profession.toLowerCase().includes(searchTerm.toLowerCase()) ||
                prof.description.toLowerCase().includes(searchTerm.toLowerCase())
            );
        displayProfessionals(professionals, 'professionalsList');
    } else {
        const snapshot = await query.get();
        const professionals = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        displayProfessionals(professionals, 'professionalsList');
    }
}

// Ver perfil do profissional
async function viewProfile(professionalId) {
    window.location.href = `perfil.html?id=${professionalId}`;
}

// Carregar perfil do profissional
async function loadProfessionalProfile() {
    const urlParams = new URLSearchParams(window.location.search);
    const professionalId = urlParams.get('id');
    
    if (!professionalId) return;

    try {
        const professional = await getProfessionalById(professionalId);
        if (!professional) return;

        displayProfile(professional);
        loadReviews(professionalId);
        currentProfessionalId = professionalId;
    } catch (error) {
        console.error('Erro ao carregar perfil:', error);
    }
}

// Exibir perfil do profissional
function displayProfile(professional) {
    const container = document.getElementById('profilePage');
    if (!container) return;

    container.innerHTML = `
        <div class="profile-header">
            <div class="profile-avatar">
                <img src="${professional.photoURL || 'https://via.placeholder.com/300x300'}" alt="${professional.name}">
            </div>
            <div class="profile-info">
                <h2>${professional.name}</h2>
                <p class="profession">${professional.profession}</p>
                <p class="description">${professional.description}</p>
                
                <div class="profile-stats">
                    <div class="stat">
                        <div class="stat-value">${professional.rating || 0}</div>
                        <div class="stat-label">Avaliação</div>
                    </div>
                    <div class="stat">
                        <div class="stat-value">${professional.reviewsCount || 0}</div>
                        <div class="stat-label">Avaliações</div>
                    </div>
                    <div class="stat">
                        <div class="stat-value">${professional.jobsCompleted || 0}</div>
                        <div class="stat-label">Serviços</div>
                    </div>
                </div>
                
                <div class="profile-details">
                    <p><i class="fas fa-map-marker-alt"></i> ${professional.neighborhood}, ${professional.city}</p>
                    <p><i class="fas fa-tag"></i> R$ ${professional.price}</p>
                </div>
                
                <div class="profile-actions">
                    <a href="https://wa.me/55${professional.whatsapp}" class="btn-whatsapp-large" target="_blank">
                        <i class="fab fa-whatsapp"></i> Chamar no WhatsApp
                    </a>
                    <button class="btn-request" onclick="showRequestModal('${professional.id}')">
                        <i class="fas fa-calendar-check"></i> Solicitar serviço
                    </button>
                </div>
            </div>
        </div>
        
        <div class="reviews-section" id="reviewsSection">
            <h3>Avaliações dos clientes</h3>
            <div id="reviewsList"></div>
            <button class="btn-review" onclick="showReviewModal()">Avaliar este profissional</button>
        </div>
    `;
}

// Carregar avaliações
async function loadReviews(professionalId) {
    try {
        const snapshot = await db.collection('professionals')
            .doc(professionalId)
            .collection('reviews')
            .orderBy('createdAt', 'desc')
            .get();

        const reviews = snapshot.docs.map(doc => doc.data());
        displayReviews(reviews);
    } catch (error) {
        console.error('Erro ao carregar avaliações:', error);
    }
}

// Exibir avaliações
function displayReviews(reviews) {
    const container = document.getElementById('reviewsList');
    if (!container) return;

    if (reviews.length === 0) {
        container.innerHTML = '<p class="no-reviews">Nenhuma avaliação ainda.</p>';
        return;
    }

    container.innerHTML = reviews.map(review => `
        <div class="review-card">
            <div class="review-header">
                <span class="reviewer-name">${review.userName}</span>
                <span class="review-rating">${generateStars(review.rating)}</span>
            </div>
            <p class="review-comment">${review.comment}</p>
            <small class="review-date">${formatDate(review.createdAt)}</small>
        </div>
    `).join('');
}

// Formatar data
function formatDate(timestamp) {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    return new Intl.DateTimeFormat('pt-BR').format(date);
}

// Mostrar modal de avaliação
function showReviewModal() {
    if (!currentUser) {
        alert('Faça login para avaliar este profissional');
        window.location.href = 'login.html';
        return;
    }

    document.getElementById('reviewModal').style.display = 'flex';
    setupRatingStars();
}

// Configurar estrelas de avaliação
function setupRatingStars() {
    const stars = document.querySelectorAll('.rating-stars i');
    stars.forEach(star => {
        star.addEventListener('click', function() {
            const rating = parseInt(this.dataset.rating);
            selectedRating = rating;
            
            stars.forEach((s, index) => {
                if (index < rating) {
                    s.className = 'fas fa-star';
                } else {
                    s.className = 'far fa-star';
                }
            });
        });
    });
}

// Enviar avaliação
async function submitReview() {
    if (!selectedRating) {
        alert('Selecione uma nota');
        return;
    }

    const comment = document.getElementById('reviewComment').value;
    
    try {
        await addReview(currentProfessionalId, {
            userId: currentUser.uid,
            userName: currentUser.displayName || 'Cliente',
            rating: selectedRating,
            comment: comment,
            createdAt: new Date()
        });

        alert('Avaliação enviada com sucesso!');
        document.getElementById('reviewModal').style.display = 'none';
        loadReviews(currentProfessionalId);
    } catch (error) {
        alert('Erro ao enviar avaliação: ' + error.message);
    }
}

// Mostrar solicitação de serviço
function showRequestModal(professionalId) {
    if (!currentUser) {
        alert('Faça login para solicitar este serviço');
        window.location.href = 'login.html';
        return;
    }

    // Implementar modal de solicitação
    alert('Funcionalidade de solicitação será implementada em breve!');
}

// Inicializar listener de autenticação
function initializeAuthListener() {
    auth.onAuthStateChanged(async (user) => {
        currentUser = user;
        updateUIForAuth(user);
        
        if (user) {
            // Carregar dados do usuário
            const userDoc = await db.collection('users').doc(user.uid).get();
            if (userDoc.exists) {
                const userData = userDoc.data();
                if (userData.type === 'professional') {
                    loadProfessionalDashboard(user.uid);
                }
            }
        }
    });
}

// Atualizar UI baseado no estado de autenticação
function updateUIForAuth(user) {
    // Atualizar menus, botões, etc
}

// Carregar dashboard do profissional
async function loadProfessionalDashboard(userId) {
    try {
        const professionalDoc = await db.collection('professionals').doc(userId).get();
        if (professionalDoc.exists) {
            displayProfessionalDashboard(professionalDoc.data());
        }
    } catch (error) {
        console.error('Erro ao carregar dashboard:', error);
    }
}

// Event Listeners
function setupEventListeners() {
    // Formulário de login
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            
            const result = await loginUser(email, password);
            if (result.success) {
                window.location.href = 'index.html';
            } else {
                alert('Erro no login: ' + result.error);
            }
        });
    }

    // Formulário de cadastro
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('regName').value;
            const email = document.getElementById('regEmail').value;
            const password = document.getElementById('regPassword').value;
            const accountType = document.querySelector('input[name="accountType"]:checked').value;
            
            const result = await registerUser(email, password, {
                name: name,
                type: accountType,
                createdAt: new Date()
            });
            
            if (result.success) {
                if (accountType === 'professional') {
                    window.location.href = 'dashboard.html?edit=true';
                } else {
                    window.location.href = 'index.html';
                }
            } else {
                alert('Erro no cadastro: ' + result.error);
            }
        });
    }

    // Busca na home
    const searchHome = document.getElementById('searchHome');
    if (searchHome) {
        searchHome.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                window.location.href = `profissionais.html?search=${searchHome.value}`;
            }
        });
    }

    // Botão de busca
    const searchBtn = document.querySelector('.btn-search');
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            const searchTerm = document.getElementById('searchHome').value;
            window.location.href = `profissionais.html?search=${searchTerm}`;
        });
    }
}

// Funções utilitárias
function searchByCategory(category) {
    window.location.href = `profissionais.html?category=${category}`;
}

function applyFilters() {
    searchProfessionals();
}

function showTab(tabName) {
    // Implementar troca de abas no dashboard
}

function showEditProfile() {
    // Implementar edição de perfil
}

function logout() {
    firebase.auth().signOut();
    window.location.href = 'index.html';
}