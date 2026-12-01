# Espace privé de Marie Eve (Supabase)

Projet Supabase « marie-eve-espace » (région Paris, `wtzyrdeqndeyydudbilw`).
Ces fichiers sont une copie de ce qui est déjà appliqué sur le projet, pour mémoire.

- `migrations/` : tables, sécurité (RLS), fonction publique `nouvelle_demande` (formulaire du site), tâche planifiée.
- `functions/rappels/` : notifications (nouvelle demande, résumé de 8 h, cliente qui attend depuis 48 h, rappel la veille à 18 h, 1 h avant le RDV). Appelée toutes les 5 min par pg_cron.

Les clés de notification (VAPID) et le secret du cron sont dans le coffre (Vault) du projet, jamais dans le dépôt.
Seul le premier compte créé peut se connecter : toute autre inscription est refusée par un déclencheur.
