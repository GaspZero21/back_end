'use strict';

// Static badge definitions. trigger = the event that prompts a check.
const BADGES = [
  // ─── Beginner ──────────────────────────────────────────────
  {
    key: 'first_donation',
    name: "J'me lance",
    description: 'Publier son premier don',
    trigger: 'DONATION_CREATED',
  },
  {
    key: 'first_pickup',
    name: 'Sauveur débutant',
    description: 'Récupérer son premier don',
    trigger: 'RESERVATION_COMPLETED',
  },
  // ─── Regular engagement ────────────────────────────────────
  {
    key: 'green_hand',
    name: 'Main verte',
    description: '10 dons publiés',
    trigger: 'DONATION_CREATED',
  },
  {
    key: 'recycler',
    name: 'Recycleur',
    description: '20 récupérations effectuées',
    trigger: 'RESERVATION_COMPLETED',
  },
  // ─── Excellence ────────────────────────────────────────────
  {
    key: 'food_saver',
    name: 'Garde du Frigo',
    description: 'Promu Food Saver',
    trigger: 'FOOD_SAVER_PROMOTED',
  },
  {
    key: 'balanced',
    name: 'Équilibré',
    description: 'Avoir donné dans 5 catégories différentes',
    trigger: 'DONATION_CREATED',
  },
  {
    key: 'firefighter',
    name: 'Pompier',
    description: '10 dons urgents récupérés',
    trigger: 'RESERVATION_COMPLETED',
  },
];

module.exports = BADGES;
