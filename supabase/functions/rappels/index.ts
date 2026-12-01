// Rappels et notifications de l'espace de Marie Eve.
// Appelée toutes les 5 minutes par pg_cron (en-tête x-cron-secret).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const TZ = "Europe/Paris";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

function partsParis(d: Date) {
  const f = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(d)) p[x.type] = x.value;
  return { date: `${p.year}-${p.month}-${p.day}`, heure: Number(p.hour), hhmm: `${p.hour} h ${p.minute}` };
}
const nomRdv = (r: any) => r.clientes ? [r.clientes.prenom, r.clientes.nom].filter(Boolean).join(" ") : (r.nom_libre || "Rendez-vous");

Deno.serve(async (req) => {
  const { data: secrets, error } = await db.rpc("lire_secrets");
  if (error || !secrets) return new Response("config", { status: 500 });
  if (req.headers.get("x-cron-secret") !== secrets.cron_secret) return new Response("non", { status: 401 });
  webpush.setVapidDetails("https://marie-eve-two.vercel.app", secrets.vapid_public, secrets.vapid_prive);

  const { data: abos } = await db.from("push_abonnements").select("*");
  const envoyes: string[] = [];
  async function pousser(titre: string, corps: string, url = "/espace/", tag?: string) {
    envoyes.push(titre);
    for (const a of abos || []) {
      try {
        await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
          JSON.stringify({ titre, corps, url, tag }), { TTL: 3600 * 6 });
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("push_abonnements").delete().eq("id", a.id);
      }
    }
  }

  const maintenant = new Date();
  const paris = partsParis(maintenant);

  // 1. Nouvelles demandes reçues par le formulaire du site
  const { data: demandes } = await db.from("clientes").select("id, prenom, soin_souhaite").eq("demande_notifiee", false);
  for (const c of demandes || []) {
    await pousser(`Nouvelle demande : ${c.prenom}`, c.soin_souhaite ? `Pour « ${c.soin_souhaite} ». Touchez pour répondre.` : "Touchez pour lui répondre.", `/espace/#cliente=${c.id}`, "demande-" + c.id);
    await db.from("clientes").update({ demande_notifiee: true }).eq("id", c.id);
  }

  // 2. Clientes qui attendent depuis plus de 48 h
  const limite = new Date(maintenant.getTime() - 48 * 3600e3).toISOString();
  const { data: oubliees } = await db.from("clientes").select("id, prenom").eq("statut", "a_repondre").eq("alerte_envoyee", false).lt("attend_depuis", limite);
  if (oubliees && oubliees.length && paris.heure >= 9 && paris.heure < 21) {
    const noms = oubliees.map((c) => c.prenom);
    const corps = noms.length === 1 ? `${noms[0]} attend votre réponse depuis plus de 2 jours.`
      : `${noms.slice(0, 4).join(", ")}${noms.length > 4 ? ` et ${noms.length - 4} autres` : ""} attendent votre réponse depuis plus de 2 jours.`;
    await pousser("Réponses en attente", corps, "/espace/", "attente");
    await db.from("clientes").update({ alerte_envoyee: true }).in("id", oubliees.map((c) => c.id));
  }

  // 3. Résumé du matin (8 h)
  if (paris.heure === 8) {
    const cle = "resume:" + paris.date;
    const { error: dejà } = await db.from("envois").insert({ cle });
    if (!dejà) {
      const debut = new Date(maintenant.getTime() - 12 * 3600e3).toISOString();
      const fin = new Date(maintenant.getTime() + 24 * 3600e3).toISOString();
      const { data: rdvs } = await db.from("rendez_vous").select("debut, nom_libre, clientes(prenom, nom)").gte("debut", debut).lt("debut", fin).order("debut");
      const aujourdhui = (rdvs || []).filter((r) => partsParis(new Date(r.debut)).date === paris.date);
      const { count } = await db.from("clientes").select("id", { count: "exact", head: true }).eq("statut", "a_repondre");
      const lignes = [];
      lignes.push(aujourdhui.length ? `${aujourdhui.length} rendez-vous : ` + aujourdhui.map((r) => `${partsParis(new Date(r.debut)).hhmm} ${nomRdv(r)}`).join(", ") : "Aucun rendez-vous aujourd’hui.");
      if (count) lignes.push(`${count} cliente${count > 1 ? "s" : ""} à qui répondre.`);
      await pousser("Bonjour Marie Eve", lignes.join(" "), "/espace/", "resume");
    }
  }

  // 4. La veille à 18 h : penser à envoyer le rappel
  if (paris.heure >= 18 && paris.heure < 22) {
    const demain = partsParis(new Date(maintenant.getTime() + 24 * 3600e3)).date;
    const { data: rdvs } = await db.from("rendez_vous").select("id, debut, nom_libre, clientes(prenom, nom)").eq("rappel_veille_notifie", false)
      .gte("debut", maintenant.toISOString()).lt("debut", new Date(maintenant.getTime() + 36 * 3600e3).toISOString());
    for (const r of (rdvs || []).filter((r) => partsParis(new Date(r.debut)).date === demain)) {
      await pousser(`Demain ${partsParis(new Date(r.debut)).hhmm} : ${nomRdv(r)}`, "Pensez à lui envoyer le message de rappel.", `/espace/#rdv=${r.id}`, "veille-" + r.id);
      await db.from("rendez_vous").update({ rappel_veille_notifie: true }).eq("id", r.id);
    }
  }

  // 5. Une heure avant le rendez-vous
  const { data: proches } = await db.from("rendez_vous").select("id, debut, soin, nom_libre, clientes(prenom, nom)").eq("rappel_heure_notifie", false)
    .gte("debut", maintenant.toISOString()).lt("debut", new Date(maintenant.getTime() + 65 * 60e3).toISOString());
  for (const r of proches || []) {
    await pousser(`À ${partsParis(new Date(r.debut)).hhmm} : ${nomRdv(r)}`, r.soin ? r.soin : "Rendez-vous dans moins d’une heure.", `/espace/#rdv=${r.id}`, "heure-" + r.id);
    await db.from("rendez_vous").update({ rappel_heure_notifie: true }).eq("id", r.id);
  }

  return new Response(JSON.stringify({ ok: true, envoyes }), { headers: { "Content-Type": "application/json" } });
});
