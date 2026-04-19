/* ============================================================
   HIKAYA — app.js
   Toute la logique JavaScript du site :
   - Navigation SPA (Single Page Application)
   - Système de carte de fidélité (localStorage)
   - Espace client (inscription, connexion, points)
   - Espace admin (gestion des clients)
   - Notifications toast
   ============================================================ */

/* ============================================================
   1. NAVIGATION — Afficher la bonne "page"
   ============================================================ */

/**
 * Affiche la section demandée et masque les autres.
 * Le site est une SPA simple : toutes les sections sont dans le HTML,
 * on joue sur la classe CSS "active" pour les montrer/masquer.
 */
function showPage(pageId) {
  // Masquer toutes les pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  // Afficher la page cible
  const target = document.getElementById('page-' + pageId);
  if (target) target.classList.add('active');
  // Remonter en haut de la page
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ============================================================
   2. MENU BURGER (mobile)
   ============================================================ */

const burgerBtn  = document.getElementById('burgerBtn');
const mobileMenu = document.getElementById('mobileMenu');

burgerBtn.addEventListener('click', () => {
  mobileMenu.classList.toggle('open');
});

function closeMobile() {
  mobileMenu.classList.remove('open');
}

/* ============================================================
   3. UTILITAIRES localStorage
   ============================================================ */

// Clés utilisées dans le localStorage
const STORAGE_CLIENTS = 'hikaya_clients';      // Liste de tous les clients
const STORAGE_SESSION = 'hikaya_session';       // Email du client connecté
const STORAGE_COUNTER = 'hikaya_id_counter';   // Compteur pour générer les IDs
const STORAGE_ADMIN   = 'hikaya_admin_session'; // Booléen session admin

/** Récupère la liste complète des clients depuis localStorage */
function getClients() {
  return JSON.parse(localStorage.getItem(STORAGE_CLIENTS) || '[]');
}

/** Sauvegarde la liste des clients dans localStorage */
function saveClients(clients) {
  localStorage.setItem(STORAGE_CLIENTS, JSON.stringify(clients));
}

/** Récupère un client par son email (ou null si non trouvé) */
function getClientByEmail(email) {
  return getClients().find(c => c.email === email.toLowerCase()) || null;
}

/** Récupère un client par son ID Hikaya (ou null si non trouvé) */
function getClientById(id) {
  return getClients().find(c => c.id === id) || null;
}

/** Génère le prochain identifiant client unique : HIK-0001, HIK-0002… */
function generateClientId() {
  let counter = parseInt(localStorage.getItem(STORAGE_COUNTER) || '0') + 1;
  localStorage.setItem(STORAGE_COUNTER, counter);
  // Pad avec des zéros pour avoir toujours 4 chiffres
  return 'HIK-' + String(counter).padStart(4, '0');
}

/** Détermine le niveau de fidélité selon le nombre de points */
function getNiveau(points) {
  if (points >= 50) return { label: '🌺 VIP',      class: 'niv-vip',      emoji: '🌺' };
  if (points >= 10) return { label: '🌿 Régulier', class: 'niv-regulier', emoji: '🌿' };
  return                     { label: '🌱 Nouveau', class: 'niv-nouveau',  emoji: '🌱' };
}

/* ============================================================
   4. NOTIFICATIONS TOAST
   ============================================================ */

/**
 * Affiche une notification temporaire en bas à droite.
 * @param {string} message - Le texte à afficher
 * @param {string} type    - 'success' | 'info' | 'warning' | 'error'
 */
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  // Icône selon le type
  const icons = { success: '✓', info: 'ℹ', warning: '⚠', error: '✕' };
  toast.innerHTML = `<span>${icons[type] || '✓'}</span> ${message}`;

  container.appendChild(toast);

  // Supprimer l'élément du DOM après la fin de l'animation CSS (3.4s)
  setTimeout(() => toast.remove(), 3600);
}

/* ============================================================
   5. ESPACE CLIENT — Inscription
   ============================================================ */

function inscrireClient() {
  // Récupérer les valeurs du formulaire
  const prenom = document.getElementById('client-prenom').value.trim();
  const nom    = document.getElementById('client-nom').value.trim();
  const email  = document.getElementById('client-email').value.trim().toLowerCase();
  const etab   = document.getElementById('client-etablissement').value;

  // Validation basique
  if (!prenom || !nom || !email) {
    showToast('Veuillez remplir tous les champs obligatoires.', 'warning');
    return;
  }
  if (!email.includes('@')) {
    showToast('Veuillez entrer un email valide.', 'warning');
    return;
  }

  // Vérifier si l'email est déjà utilisé
  if (getClientByEmail(email)) {
    showToast('Cet email est déjà inscrit. Connectez-vous !', 'info');
    afficherConnexionClient();
    return;
  }

  // Créer le nouveau client
  const newClient = {
    id:          generateClientId(),
    prenom:      prenom,
    nom:         nom,
    email:       email,
    etablissement: etab || 'Non précisé',
    points:      0,            // Commence à 0 point
    cadeaux:     0,            // Nombre de boissons offertes utilisées
    dateInscription: new Date().toLocaleDateString('fr-FR')
  };

  // Sauvegarder dans la liste
  const clients = getClients();
  clients.push(newClient);
  saveClients(clients);

  // Démarrer la session client
  localStorage.setItem(STORAGE_SESSION, email);

  showToast(`Bienvenue, ${prenom} ! Votre carte ${newClient.id} est prête ☕`, 'success');
  afficherDashboardClient(newClient);
}

/* ============================================================
   6. ESPACE CLIENT — Connexion
   ============================================================ */

function afficherConnexionClient() {
  document.getElementById('client-form-section').style.display  = 'none';
  document.getElementById('client-login-section').style.display = 'block';
  document.getElementById('client-dashboard').style.display     = 'none';
}

function afficherFormInscription() {
  document.getElementById('client-form-section').style.display  = 'block';
  document.getElementById('client-login-section').style.display = 'none';
  document.getElementById('client-dashboard').style.display     = 'none';
}

function connexionClient() {
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const client = getClientByEmail(email);

  if (!client) {
    showToast('Aucun compte trouvé avec cet email.', 'error');
    return;
  }

  localStorage.setItem(STORAGE_SESSION, email);
  showToast(`Bon retour, ${client.prenom} ! ☕`, 'success');
  afficherDashboardClient(client);
}

function deconnexionClient() {
  localStorage.removeItem(STORAGE_SESSION);
  afficherFormInscription();
  showToast('Vous avez été déconnecté.', 'info');
}

/* ============================================================
   7. ESPACE CLIENT — Tableau de bord
   ============================================================ */

/**
 * Met à jour tous les éléments visuels du tableau de bord
 * avec les données du client passé en paramètre.
 */
function afficherDashboardClient(client) {
  // Cacher les formulaires, montrer le dashboard
  document.getElementById('client-form-section').style.display  = 'none';
  document.getElementById('client-login-section').style.display = 'none';
  document.getElementById('client-dashboard').style.display     = 'block';

  // Mettre à jour les infos affichées
  document.getElementById('dash-avatar').textContent     = client.prenom[0].toUpperCase();
  document.getElementById('dash-nom').textContent        = `${client.prenom} ${client.nom}`;
  document.getElementById('dash-id').textContent         = client.id;
  document.getElementById('dash-etab').textContent       = client.etablissement;
  document.getElementById('dash-qr-id').textContent      = client.id;

  // Niveau de fidélité
  const niveau = getNiveau(client.points);
  document.getElementById('dash-badge-niveau').textContent = niveau.label;

  // Stats points
  document.getElementById('dash-points').textContent  = client.points;
  document.getElementById('dash-cadeaux').textContent = client.cadeaux;

  // Points avant la prochaine récompense (cycle de 10 en 10)
  const pointsDansCycle = client.points % 10;
  const restants = pointsDansCycle === 0 && client.points > 0 ? 0 : 10 - pointsDansCycle;
  document.getElementById('dash-restants').textContent = restants;

  // Barre de progression (basée sur le cycle actuel de 10 points)
  const progressPct = (pointsDansCycle / 10) * 100;
  document.getElementById('dash-progress').style.width = progressPct + '%';
  document.getElementById('dash-progress-label').textContent =
    `${pointsDansCycle} / 10 points dans le cycle actuel`;
}

/** Rafraîchit le dashboard en rechargeant le client depuis localStorage */
function rafraichirDashboard() {
  const email = localStorage.getItem(STORAGE_SESSION);
  if (email) {
    const client = getClientByEmail(email);
    if (client) afficherDashboardClient(client);
  }
}

/* ============================================================
   8. ESPACE CLIENT — Actions (points)
   ============================================================ */

/** Ajoute 1 point au client connecté (simule un achat) */
function simulerAchat() {
  const email = localStorage.getItem(STORAGE_SESSION);
  const clients = getClients();
  const idx = clients.findIndex(c => c.email === email);
  if (idx === -1) return;

  clients[idx].points += 1;
  saveClients(clients);

  // Vérifier si le client vient d'atteindre un palier de 10
  if (clients[idx].points % 10 === 0) {
    showToast(`🎉 Félicitations ! Vous avez gagné une boisson gratuite !`, 'success');
  } else {
    showToast(`☕ +1 point ajouté ! Total : ${clients[idx].points} point(s)`, 'success');
  }

  afficherDashboardClient(clients[idx]);
}

/** Utilise 10 points pour obtenir une boisson gratuite */
function utiliserPoints() {
  const email = localStorage.getItem(STORAGE_SESSION);
  const clients = getClients();
  const idx = clients.findIndex(c => c.email === email);
  if (idx === -1) return;

  if (clients[idx].points < 10) {
    showToast(`Il vous faut 10 points pour une boisson gratuite. Vous en avez ${clients[idx].points}.`, 'warning');
    return;
  }

  // Déduire 10 points et incrémenter le compteur de cadeaux
  clients[idx].points  -= 10;
  clients[idx].cadeaux += 1;
  saveClients(clients);

  showToast(`🎁 Boisson gratuite utilisée ! Il vous reste ${clients[idx].points} points.`, 'success');
  afficherDashboardClient(clients[idx]);
}

/* ============================================================
   9. ESPACE ADMIN — Connexion / Déconnexion
   ============================================================ */

// Mot de passe admin en dur (uniquement pour la démonstration)
const ADMIN_PASSWORD = 'adminhikaya';

function connexionAdmin() {
  const pwd = document.getElementById('admin-password').value;

  if (pwd === ADMIN_PASSWORD) {
    localStorage.setItem(STORAGE_ADMIN, 'true');
    document.getElementById('admin-login-section').style.display = 'none';
    document.getElementById('admin-panel').style.display = 'block';
    showToast('Bienvenue dans l\'espace admin Hikaya 🔑', 'info');
    chargerTableauAdmin();
  } else {
    showToast('Mot de passe incorrect.', 'error');
    document.getElementById('admin-password').value = '';
  }
}

function deconnexionAdmin() {
  localStorage.removeItem(STORAGE_ADMIN);
  document.getElementById('admin-login-section').style.display = 'block';
  document.getElementById('admin-panel').style.display = 'none';
  document.getElementById('admin-password').value = '';
  showToast('Déconnexion admin effectuée.', 'info');
}

/* ============================================================
   10. ESPACE ADMIN — Tableau des clients
   ============================================================ */

/** Charge et affiche tous les clients dans le tableau admin */
function chargerTableauAdmin(filtreTexte = '') {
  const clients = getClients();
  const tbody   = document.getElementById('clients-tbody');
  const noMsg   = document.getElementById('no-clients-msg');
  const table   = document.getElementById('clients-table');

  // Filtrer selon la barre de recherche
  const filtre = filtreTexte.toLowerCase();
  const filtered = clients.filter(c =>
    c.nom.toLowerCase().includes(filtre)     ||
    c.prenom.toLowerCase().includes(filtre)  ||
    c.email.toLowerCase().includes(filtre)   ||
    c.id.toLowerCase().includes(filtre)
  );

  // Mettre à jour les stats rapides
  const totalVip = clients.filter(c => c.points >= 50).length;
  const totalPts = clients.reduce((sum, c) => sum + c.points, 0);
  document.getElementById('admin-total-clients').textContent = clients.length;
  document.getElementById('admin-total-points').textContent  = totalPts;
  document.getElementById('admin-total-vip').textContent     = totalVip;

  // Afficher ou cacher le message "aucun client"
  if (filtered.length === 0) {
    table.style.display = 'none';
    noMsg.style.display = 'block';
    noMsg.textContent   = clients.length === 0
      ? 'Aucun client inscrit pour le moment.'
      : 'Aucun client ne correspond à votre recherche.';
    return;
  }
  table.style.display = 'table';
  noMsg.style.display = 'none';

  // Générer les lignes du tableau
  tbody.innerHTML = '';
  filtered.forEach(client => {
    const niveau = getNiveau(client.points);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="table-id">${client.id}</span></td>
      <td>${client.prenom} ${client.nom}</td>
      <td>${client.email}</td>
      <td>${client.etablissement}</td>
      <td><strong>${client.points}</strong></td>
      <td><span class="table-niveau ${niveau.class}">${niveau.label}</span></td>
      <td>
        <div class="table-actions">
          <button class="btn-sm blue"  onclick="adminModifierPoints('${client.email}', 1)">+1</button>
          <button class="btn-sm green" onclick="adminModifierPoints('${client.email}', 5)">+5</button>
          <button class="btn-sm red"   onclick="adminResetPoints('${client.email}')">Reset</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

/** Filtre la liste selon la valeur de la barre de recherche */
function filtrerClients() {
  const val = document.getElementById('admin-search-input').value;
  chargerTableauAdmin(val);
}

/** Modifie les points d'un client depuis le panneau admin */
function adminModifierPoints(email, delta) {
  const clients = getClients();
  const idx = clients.findIndex(c => c.email === email);
  if (idx === -1) return;

  clients[idx].points = Math.max(0, clients[idx].points + delta);
  saveClients(clients);

  showToast(`${delta > 0 ? '+' : ''}${delta} point(s) pour ${clients[idx].prenom}.`, 'success');
  chargerTableauAdmin(document.getElementById('admin-search-input').value);
}

/** Remet à zéro les points d'un client */
function adminResetPoints(email) {
  const clients = getClients();
  const idx = clients.findIndex(c => c.email === email);
  if (idx === -1) return;

  const nom = clients[idx].prenom;
  if (!confirm(`Réinitialiser les points de ${nom} à 0 ?`)) return;

  clients[idx].points = 0;
  saveClients(clients);

  showToast(`Points de ${nom} remis à zéro.`, 'warning');
  chargerTableauAdmin(document.getElementById('admin-search-input').value);
}

/* ============================================================
   11. INITIALISATION AU CHARGEMENT DE LA PAGE
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  // --- Afficher la page d'accueil par défaut ---
  showPage('accueil');

  // --- Restaurer la session client si elle existe ---
  const sessionEmail = localStorage.getItem(STORAGE_SESSION);
  if (sessionEmail) {
    const client = getClientByEmail(sessionEmail);
    if (client) {
      // L'utilisateur était connecté : on prépare le dashboard
      // mais on n'affiche pas encore (l'user doit naviguer vers Espace Client)
      // On configure juste l'état des div
      document.getElementById('client-form-section').style.display  = 'none';
      document.getElementById('client-login-section').style.display = 'none';
      document.getElementById('client-dashboard').style.display     = 'none';
    }
  }

  // --- Restaurer la session admin si elle existe ---
  const sessionAdmin = localStorage.getItem(STORAGE_ADMIN);
  if (sessionAdmin === 'true') {
    // L'admin était connecté : préparer le panneau
    document.getElementById('admin-login-section').style.display = 'none';
    document.getElementById('admin-panel').style.display         = 'none'; // Caché jusqu'à navigation
  }

});

/**
 * Intercepte la navigation vers l'Espace Client :
 * si l'utilisateur a déjà une session, montre le dashboard directement.
 * Sinon, montre le formulaire d'inscription.
 * Cette logique est appelée depuis les liens <a onclick="showPage(...)">
 */

// On surcharge showPage pour ajouter cette logique après le changement de vue
const _originalShowPage = showPage;
window.showPage = function(pageId) {
  _originalShowPage(pageId);

  // Logique spécifique à l'espace client
  if (pageId === 'client') {
    const sessionEmail = localStorage.getItem(STORAGE_SESSION);
    if (sessionEmail) {
      const client = getClientByEmail(sessionEmail);
      if (client) {
        afficherDashboardClient(client);
        return;
      }
    }
    // Pas de session : formulaire d'inscription
    afficherFormInscription();
  }

  // Logique spécifique à l'espace admin
  if (pageId === 'admin') {
    const sessionAdmin = localStorage.getItem(STORAGE_ADMIN);
    if (sessionAdmin === 'true') {
      document.getElementById('admin-login-section').style.display = 'none';
      document.getElementById('admin-panel').style.display         = 'block';
      chargerTableauAdmin();
    } else {
      document.getElementById('admin-login-section').style.display = 'block';
      document.getElementById('admin-panel').style.display         = 'none';
    }
  }
};

/* ============================================================
   12. QUESTIONNAIRE — Collecte & soumission
   ============================================================ */

/**
 * Récupère la valeur des boutons radio d'un groupe.
 * Retourne null si aucun n'est coché.
 */
function getRadioVal(name) {
  const checked = document.querySelector(`input[name="${name}"]:checked`);
  return checked ? checked.value : null;
}

/**
 * Récupère les valeurs de tous les checkboxes cochés d'un groupe.
 * Retourne un tableau (vide si aucun coché).
 */
function getCheckboxVals(name) {
  return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`))
              .map(el => el.value);
}

/**
 * Soumet le questionnaire :
 * - valide les champs obligatoires,
 * - sauvegarde les réponses dans localStorage,
 * - ouvre le vrai Google Form en redirigeant (optionnel),
 * - affiche la confirmation.
 */
function soumettreQuestionnaire() {
  // Vérification des champs obligatoires
  const sexe  = getRadioVal('sexe');
  const age   = getRadioVal('age');
  const etab  = getRadioVal('etab');
  const niveau = getRadioVal('niveau');

  if (!sexe || !age || !etab || !niveau) {
    showToast('Merci de répondre aux questions obligatoires (Sexe, Âge, Établissement, Niveau).', 'warning');
    // Faire défiler vers le haut de la section profil
    document.querySelector('.q-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }

  // Collecter toutes les réponses
  const reponses = {
    date:          new Date().toLocaleString('fr-FR'),
    sexe:          sexe,
    age:           age,
    etablissement: etab,
    niveau:        niveau,
    situation:     getRadioVal('situation'),
    frequence:     getRadioVal('freq'),
    lieux:         getCheckboxVals('lieu'),
    budget:        getRadioVal('budget'),
    raisons:       getCheckboxVals('raison'),
    criteres:      getCheckboxVals('critere'),
    connu:         getRadioVal('connu'),
    attractivite:  getRadioVal('attractivite'),
    plait:         getCheckboxVals('plait'),
    achat_fleurs:  getRadioVal('achat_fleurs'),
    boissons:      getCheckboxVals('boissons'),
    plus_cher:     getRadioVal('plus_cher'),
    prix_boisson:  getRadioVal('prix_boisson'),
    prix_bouquet:  getRadioVal('prix_bouquet'),
    produits:      getCheckboxVals('produits'),
    ambiance:      getRadioVal('ambiance'),
    horaires:      getCheckboxVals('horaires'),
    localisation:  getRadioVal('localisation'),
    services:      getCheckboxVals('services'),
    events:        getCheckboxVals('events'),
    motivation:    document.getElementById('q-motivation')?.value || '',
    suggestions:   document.getElementById('q-suggestions')?.value || '',
    invitation:    getRadioVal('invitation'),
    contact:       document.getElementById('q-contact')?.value || ''
  };

  // Sauvegarder dans localStorage (liste de toutes les réponses)
  const toutesReponses = JSON.parse(localStorage.getItem('hikaya_reponses') || '[]');
  toutesReponses.push(reponses);
  localStorage.setItem('hikaya_reponses', JSON.stringify(toutesReponses));

  // Masquer le formulaire, afficher la confirmation
  document.querySelectorAll('.q-section, .q-submit-row, .questionnaire-intro, .questionnaire-banner').forEach(el => {
    el.style.display = 'none';
  });
  document.getElementById('q-confirmation').style.display = 'block';

  showToast('🌸 Merci pour votre participation !', 'success');

  // Optionnel : ouvrir le vrai Google Form dans un nouvel onglet en parallèle
  // Décommentez la ligne ci-dessous si vous voulez aussi envoyer vers Google Forms :
  // window.open('https://docs.google.com/forms/d/e/1FAIpQLScGCxr-t4u0sBpwxoQgIIIdHGPdnaH60Zv7coRkfBR7XjOybA/viewform', '_blank');
}
