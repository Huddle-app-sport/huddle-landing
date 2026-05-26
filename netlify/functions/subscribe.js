exports.handler = async function (event) {

  // Accepte uniquement les POST
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Méthode non autorisée" }) };
  }

  // Récupère l'email depuis le body
  let email;
  try {
    const body = JSON.parse(event.body);
    email = body.email?.trim();
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Body invalide" }) };
  }

  // Validation basique
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { statusCode: 400, body: JSON.stringify({ error: "Email invalide" }) };
  }

  // Clé API depuis les variables d'environnement Netlify (jamais dans le code)
  const BREVO_API_KEY = process.env.BREVO_API_KEY;
  const BREVO_LIST_ID = 3;

  if (!BREVO_API_KEY) {
    return { statusCode: 500, body: JSON.stringify({ error: "Clé API manquante" }) };
  }

  // Appel à l'API Brevo côté serveur
  try {
    const res = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": BREVO_API_KEY,
      },
      body: JSON.stringify({
        email,
        listIds: [BREVO_LIST_ID],
        updateEnabled: true,
      }),
    });

    // 201 = créé, 204 = mis à jour — les deux sont OK
    if (res.ok || res.status === 204) {
      return { statusCode: 200, body: JSON.stringify({ success: true }) };
    }

    const data = await res.json().catch(() => ({}));

    // Contact déjà dans la liste → on affiche quand même le succès
    if (data.code === "duplicate_parameter") {
      return { statusCode: 200, body: JSON.stringify({ success: true }) };
    }

    return {
      statusCode: res.status,
      body: JSON.stringify({ error: data.message || "Erreur Brevo" }),
    };

  } catch (err) {
    console.error("Erreur Brevo :", err);
    return { statusCode: 500, body: JSON.stringify({ error: "Erreur serveur" }) };
  }
};
