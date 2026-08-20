// ============================================================================
// CONFIGURATION DU CTF — c'est (presque) le seul fichier à modifier.
//
// Chaque entrée de `flags` correspond à un verrou hydraulique sur la porte.
// Seul le hash SHA-256 du flag est présent ici : générez-le avec
//   npm run hash -- "FLAG{VOTRE_FLAG}"
// L'ordre de saisie des flags est libre ; le nombre de verrous affichés
// s'adapte automatiquement à la longueur de ce tableau.
//
// Flags de DÉMO (à remplacer avant mise en production !) :
//   FLAG{SONAR}  FLAG{REACTOR}  FLAG{BALLAST}  FLAG{TORPEDO}  FLAG{PERISCOPE}
// ============================================================================

export const CONFIG = {
  terminalTitle: 'NAVALSEC v2.1 — ACCESS CONTROL',
  hudTitle: 'NAVALSEC',
  hudSubtitle: ' // SAS N°7',

  flags: [
    { id: 'lock-1', label: 'SONAR',     hash: '984429215845012017c87b6b256dedb429100ca8863114d9858ff730b53ae796' },
    { id: 'lock-2', label: 'RÉACTEUR',  hash: '4aa5c5d57036c295c9459dc0d3c6325b2a197d7e1f3f179e651c8597989d05ec' },
    { id: 'lock-3', label: 'BALLAST',   hash: 'f893d0efa7ea7493ba6d49a562ab634f70199351e7460f96616ced97aeeb7b33' },
    { id: 'lock-4', label: 'TORPILLE',  hash: 'a27f68f1de566163c9dd3ddc78a6b7740699c578b16bbb5f6eb2078f04ba3b6b' },
    { id: 'lock-5', label: 'PÉRISCOPE', hash: 'cef4f725e2501914bcb0b02b8b5cd6331ad39527b18f3a7748a78d911b799c26' },
  ],

  boot: [
    'NAVALSEC v2.1 — SYSTÈME DE CONTRÔLE D\'ACCÈS',
    'Initialisation du bus hydraulique........ OK',
    'Liaison sonar passive.................... OK',
    'Chiffrement des verrous.................. SHA-256',
    '{N} VERROUS ENGAGÉS — SAS SCELLÉ.',   // {N} = nombre de flags configurés
    'Saisissez un code d\'accès (ou « help »).',
  ],

  victory: {
    title: 'ACCÈS AUTORISÉ',
    message:
      'Bienvenue à bord, opérateur.\n' +
      'Les 5 verrous du sas n°7 sont levés.\n\n' +
      'L\'équipe Cyber & Cloud vous félicite —\n' +
      'peu franchissent cette porte.\n\n' +
      'Présentez-vous au PC sécurité avec le mot de passe :\n' +
      '« LOOSE LIPS SINK SHIPS »',
  },

  // Répliques du terminal quand un flag est refusé (en boucle, de + en + narquois)
  denials: [
    'ACCESS DENIED — code invalide.',
    'ACCESS DENIED — toujours pas.',
    'ACCESS DENIED — l\'hydraulique reste de marbre.',
    'ACCESS DENIED — le sonar a ri. Un sonar. A ri.',
    'ACCESS DENIED — tentative consignée au journal de bord.',
    'ACCESS DENIED — même le canard en plastique est déçu.',
  ],
};
